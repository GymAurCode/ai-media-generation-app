import { z } from "zod";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { User } from "../models/User.js";
import { BadRequestError, UnauthorizedError } from "../utils/errors.js";
import { AuthService } from "../services/AuthService.js";

export const getMe = asyncHandler(async (req, res) => {
  if (!req.auth) throw new UnauthorizedError();
  const user = await AuthService.publicUser(req.auth.userId);
  res.json({ user });
});

export const updateMe = asyncHandler(async (req, res) => {
  if (!req.auth) throw new UnauthorizedError();
  const schema = z.object({
    name: z.string().min(1).max(80).optional(),
    avatarUrl: z.string().url().optional()
  });
  const body = schema.parse(req.body);

  const updated = await User.findByIdAndUpdate(
    req.auth.userId,
    { $set: { ...(body.name ? { name: body.name } : {}), ...(body.avatarUrl ? { avatarUrl: body.avatarUrl } : {}) } },
    { new: true }
  )
    .select("email name avatarUrl plan subscriptionStatus role disabled createdAt updatedAt")
    .lean();

  if (!updated) throw new BadRequestError("User not found");
  res.json({
    user: {
      id: String(updated._id),
      email: updated.email,
      name: updated.name,
      avatarUrl: updated.avatarUrl,
      plan: updated.plan,
      subscriptionStatus: updated.subscriptionStatus,
      role: updated.role,
      disabled: updated.disabled,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt
    }
  });
});

