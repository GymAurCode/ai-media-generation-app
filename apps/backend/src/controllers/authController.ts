import { z } from "zod";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { AuthService } from "../services/AuthService.js";

export const register = asyncHandler(async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(1).max(80).optional()
  });
  const body = schema.parse(req.body);
  const out = await AuthService.register(body);
  res.json(out);
});

export const login = asyncHandler(async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(8)
  });
  const body = schema.parse(req.body);
  const out = await AuthService.login(body);
  res.json(out);
});

export const refresh = asyncHandler(async (req, res) => {
  const schema = z.object({ refreshToken: z.string().min(1) });
  const body = schema.parse(req.body);
  const out = await AuthService.refresh(body.refreshToken);
  res.json(out);
});

export const logout = asyncHandler(async (req, res) => {
  const schema = z.object({ refreshToken: z.string().min(1) });
  const body = schema.parse(req.body);
  await AuthService.logout(body.refreshToken);
  res.json({ ok: true });
});

