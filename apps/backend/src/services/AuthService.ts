import bcrypt from "bcryptjs";
import dayjs from "dayjs";
import { nanoid } from "nanoid";
import { env } from "../config/env.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { User } from "../models/User.js";
import { BadRequestError, UnauthorizedError } from "../utils/errors.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt.js";

export class AuthService {
  static async register(input: { email: string; password: string; name?: string }) {
    const email = input.email.trim().toLowerCase();
    const existing = await User.findOne({ email }).lean();
    if (existing) throw new BadRequestError("Email already in use");

    const passwordHash = await bcrypt.hash(input.password, 12);
    const role = env.ADMIN_EMAILS.includes(email) ? "admin" : "user";
    const user = await User.create({
      email,
      passwordHash,
      name: input.name?.trim() ?? "",
      role
    });

    const tokens = await AuthService.issueTokens({ userId: String(user._id) });
    return { user: await AuthService.publicUser(String(user._id)), ...tokens };
  }

  static async login(input: { email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user || user.disabled) throw new UnauthorizedError("Invalid credentials");

    const ok = await bcrypt.compare(input.password, user.passwordHash);
    if (!ok) throw new UnauthorizedError("Invalid credentials");

    const tokens = await AuthService.issueTokens({ userId: String(user._id) });
    return { user: await AuthService.publicUser(String(user._id)), ...tokens };
  }

  static async refresh(refreshToken: string) {
    let claims: { sub: string; tid: string };
    try {
      claims = verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError("Invalid refresh token");
    }

    const tokenDoc = await RefreshToken.findOne({
      userId: claims.sub,
      tokenId: claims.tid,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    });
    if (!tokenDoc) throw new UnauthorizedError("Refresh token revoked");

    const ok = await bcrypt.compare(refreshToken, tokenDoc.tokenHash);
    if (!ok) throw new UnauthorizedError("Refresh token mismatch");

    tokenDoc.revokedAt = new Date();
    await tokenDoc.save();

    const tokens = await AuthService.issueTokens({ userId: claims.sub });
    return tokens;
  }

  static async logout(refreshToken: string) {
    try {
      const claims = verifyRefreshToken(refreshToken);
      await RefreshToken.updateOne(
        { userId: claims.sub, tokenId: claims.tid, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    } catch {
      // Best-effort revoke.
    }
  }

  static async issueTokens(input: { userId: string }) {
    const user = await User.findById(input.userId).select("email role plan disabled").lean();
    if (!user || user.disabled) throw new UnauthorizedError();

    const tokenId = nanoid(24);
    const accessToken = signAccessToken({
      sub: String(user._id),
      email: user.email,
      role: user.role,
      plan: user.plan
    });
    const refreshToken = signRefreshToken({ sub: String(user._id), tid: tokenId });

    const tokenHash = await bcrypt.hash(refreshToken, 12);
    const expiresAt = dayjs().add(env.JWT_REFRESH_TTL_DAYS, "day").toDate();

    await RefreshToken.create({
      userId: user._id,
      tokenId,
      tokenHash,
      expiresAt
    });

    return { accessToken, refreshToken };
  }

  static async publicUser(userId: string) {
    const user = await User.findById(userId)
      .select("email name avatarUrl plan subscriptionStatus role disabled createdAt updatedAt")
      .lean();
    if (!user) throw new UnauthorizedError();
    return {
      id: String(user._id),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      plan: user.plan,
      subscriptionStatus: user.subscriptionStatus,
      role: user.role,
      disabled: user.disabled,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }
}

