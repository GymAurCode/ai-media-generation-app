import jwt, { type Secret, type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";

export type AccessTokenClaims = {
  sub: string;
  email: string;
  role: "user" | "admin";
  plan: "free" | "pro";
};

export type RefreshTokenClaims = {
  sub: string;
  tid: string; // token id
};

export function signAccessToken(claims: AccessTokenClaims) {
  const options: SignOptions = { expiresIn: env.JWT_ACCESS_TTL_SECONDS };
  return jwt.sign(claims as object, env.JWT_ACCESS_SECRET as Secret, options);
}

export function signRefreshToken(claims: RefreshTokenClaims) {
  const expiresInSeconds = env.JWT_REFRESH_TTL_DAYS * 24 * 3600;
  const options: SignOptions = { expiresIn: expiresInSeconds };
  return jwt.sign(claims as object, env.JWT_REFRESH_SECRET as Secret, options);
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenClaims;
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenClaims;
}

