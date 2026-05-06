import Stripe from "stripe";
import { env } from "./env.js";

export const stripe =
  env.STRIPE_SECRET_KEY && env.STRIPE_SECRET_KEY.length > 0
    ? new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: "2025-08-27.basil" })
    : null;

