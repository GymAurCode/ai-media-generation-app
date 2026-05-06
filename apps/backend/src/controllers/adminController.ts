import { z } from "zod";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { User } from "../models/User.js";
import { Generation } from "../models/Generation.js";
import { BadRequestError } from "../utils/errors.js";
import mongoose from "mongoose";

export const listUsers = asyncHandler(async (_req, res) => {
  const limit = 100;
  const users = await User.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .select("email name plan subscriptionStatus role disabled dailyUsage createdAt")
    .lean();
  res.json({
    users: users.map((u) => ({
      id: String(u._id),
      email: u.email,
      name: u.name,
      plan: u.plan,
      subscriptionStatus: u.subscriptionStatus,
      role: u.role,
      disabled: u.disabled,
      dailyUsage: u.dailyUsage,
      createdAt: u.createdAt
    }))
  });
});

export const userUsage = asyncHandler(async (req, res) => {
  const userId = req.params.id;
  if (!mongoose.isValidObjectId(userId)) throw new BadRequestError("Invalid user id");
  const oid = new mongoose.Types.ObjectId(userId);
  const counts = await Generation.aggregate([
    { $match: { userId: oid } },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]);
  res.json({ counts });
});

export const disableUser = asyncHandler(async (req, res) => {
  const body = z.object({ disabled: z.boolean() }).parse(req.body);
  const updated = await User.findByIdAndUpdate(req.params.id, { $set: { disabled: body.disabled } }, { new: true })
    .select("email disabled")
    .lean();
  if (!updated) throw new BadRequestError("User not found");
  res.json({ user: { id: String(updated._id), email: updated.email, disabled: updated.disabled } });
});

