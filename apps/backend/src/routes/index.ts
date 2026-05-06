import express from "express";
import multer from "multer";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";
import { userGenerationRateLimit } from "../middlewares/userRateLimit.js";
import * as authController from "../controllers/authController.js";
import * as meController from "../controllers/meController.js";
import * as generationController from "../controllers/generationController.js";
import * as billingController from "../controllers/billingController.js";
import * as adminController from "../controllers/adminController.js";
import { handleStripeWebhook } from "../controllers/stripeWebhookController.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

export const routes = express.Router();

// Webhooks need raw body (must be before JSON parsing middleware).
routes.post(
  "/webhooks/stripe",
  express.raw({ type: "application/json" }),
  (req, res) => void handleStripeWebhook(req, res)
);

routes.use(express.json({ limit: "10mb" }));

// Auth
routes.post("/auth/register", authController.register);
routes.post("/auth/login", authController.login);
routes.post("/auth/refresh", authController.refresh);
routes.post("/auth/logout", authController.logout);

// Me
routes.get("/me", requireAuth, meController.getMe);
routes.put("/me", requireAuth, meController.updateMe);

// Generation
routes.post("/generate/image", requireAuth, userGenerationRateLimit, ...generationController.createTextToImage);
routes.post("/generate/video", requireAuth, userGenerationRateLimit, ...generationController.createTextToVideo);
routes.post(
  "/generate/video-from-image",
  requireAuth,
  userGenerationRateLimit,
  upload.single("image"),
  ...generationController.createImageToVideo
);
routes.get("/generations", requireAuth, generationController.listGenerations);
routes.get("/generations/:id", requireAuth, generationController.getGeneration);

// Billing
routes.post("/billing/checkout-session", requireAuth, billingController.createCheckoutSession);

// Admin
routes.get("/admin/users", requireAuth, requireAdmin, adminController.listUsers);
routes.get("/admin/users/:id/usage", requireAuth, requireAdmin, adminController.userUsage);
routes.patch("/admin/users/:id", requireAuth, requireAdmin, adminController.disableUser);

