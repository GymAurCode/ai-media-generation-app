import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { stripe } from "../config/stripe.js";
import { User } from "../models/User.js";

export async function handleStripeWebhook(req: Request, res: Response) {
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) return res.status(400).send("Stripe not configured");

  const sig = req.headers["stripe-signature"];
  if (!sig || Array.isArray(sig)) return res.status(400).send("Missing signature");

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return res.status(400).send("Invalid signature");
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as { customer?: string; subscription?: string; metadata?: { userId?: string } };
        const userId = session.metadata?.userId;
        if (userId) {
          await User.updateOne(
            { _id: userId },
            {
              $set: {
                plan: "pro",
                subscriptionStatus: "active",
                stripeCustomerId: session.customer ?? "",
                stripeSubscriptionId: session.subscription ?? ""
              }
            }
          );
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as { customer?: string };
        if (sub.customer) {
          await User.updateOne(
            { stripeCustomerId: sub.customer },
            { $set: { plan: "free", subscriptionStatus: "inactive", stripeSubscriptionId: "" } }
          );
        }
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object as { customer?: string; status?: string; id?: string };
        if (sub.customer) {
          const isActive = sub.status === "active" || sub.status === "trialing";
          await User.updateOne(
            { stripeCustomerId: sub.customer },
            {
              $set: {
                plan: isActive ? "pro" : "free",
                subscriptionStatus: sub.status ?? "unknown",
                stripeSubscriptionId: sub.id ?? ""
              }
            }
          );
        }
        break;
      }
      default:
        break;
    }

    return res.json({ received: true });
  } catch {
    return res.status(500).send("Webhook error");
  }
}

