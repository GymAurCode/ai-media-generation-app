import dayjs from "dayjs";
import type { NextFunction, Request, Response } from "express";
import { User } from "../models/User.js";
import { ForbiddenError, TooManyRequestsError } from "../utils/errors.js";

const FREE_DAILY_LIMIT = 10;

export async function enforceCanGenerate(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) return next(new ForbiddenError());
  if (req.auth.plan === "pro") return next();

  const today = dayjs().format("YYYY-MM-DD");

  // Reset daily counter if date changed; then increment with limit check.
  const user = await User.findById(req.auth.userId).select("dailyUsage disabled").lean();
  if (!user || user.disabled) return next(new ForbiddenError("Account disabled"));

  const currentDate = user.dailyUsage?.date ?? "";
  const currentCount = user.dailyUsage?.count ?? 0;
  const baseCount = currentDate === today ? currentCount : 0;
  if (baseCount >= FREE_DAILY_LIMIT) return next(new TooManyRequestsError("Daily free limit reached"));

  await User.updateOne(
    { _id: req.auth.userId },
    {
      $set: { "dailyUsage.date": today },
      $inc: { "dailyUsage.count": 1 }
    }
  );
  return next();
}

