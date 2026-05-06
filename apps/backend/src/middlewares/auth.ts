import type { NextFunction, Request, Response } from "express";
import { User } from "../models/User.js";
import { ForbiddenError, UnauthorizedError } from "../utils/errors.js";
import { verifyAccessToken } from "../utils/jwt.js";

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.toLowerCase().startsWith("bearer ")) return next(new UnauthorizedError());

  const token = header.slice("bearer ".length).trim();
  try {
    const claims = verifyAccessToken(token);
    const user = await User.findById(claims.sub).select("disabled plan role email").lean();
    if (!user || user.disabled) return next(new UnauthorizedError());

    req.auth = {
      userId: String(user._id),
      email: user.email,
      role: user.role,
      plan: user.plan
    };
    return next();
  } catch {
    return next(new UnauthorizedError());
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) return next(new UnauthorizedError());
  if (req.auth.role !== "admin") return next(new ForbiddenError());
  return next();
}

