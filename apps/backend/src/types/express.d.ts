import "express";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        email: string;
        role: "user" | "admin";
        plan: "free" | "pro";
      };
    }
  }
}

export {};

