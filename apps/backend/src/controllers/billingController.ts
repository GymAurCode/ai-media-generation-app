import { z } from "zod";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { stripe } from "../config/stripe.js";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { BadRequestError, UnauthorizedError } from "../utils/errors.js";

export const createCheckoutSession = asyncHandler(async (req, res) => {
  if (!req.auth) throw new UnauthorizedError();
  if (!stripe) throw new BadRequestError("Stripe not configured");
  if (!env.STRIPE_PRO_MONTHLY_PRICE_ID) throw new BadRequestError("Missing STRIPE_PRO_MONTHLY_PRICE_ID");

  const body = z.object({ successUrl: z.string().url(), cancelUrl: z.string().url() }).parse(req.body);

  const user = await User.findById(req.auth.userId);
  if (!user) throw new BadRequestError("User not found");

  if (!user.stripeCustomerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { userId: String(user._id) }
    });
    user.stripeCustomerId = customer.id;
    await user.save();
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: user.stripeCustomerId,
    line_items: [{ price: env.STRIPE_PRO_MONTHLY_PRICE_ID, quantity: 1 }],
    success_url: body.successUrl,
    cancel_url: body.cancelUrl,
    allow_promotion_codes: true,
    metadata: { userId: String(user._id) }
  });

  res.json({ url: session.url });
});

