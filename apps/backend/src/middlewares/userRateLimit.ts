import rateLimit from "express-rate-limit";
import type { Request } from "express";

export const userGenerationRateLimit = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.auth?.userId ?? req.ip ?? "unknown"
});

