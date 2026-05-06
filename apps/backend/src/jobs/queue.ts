import { Queue } from "bullmq";
import { redis } from "../config/redis.js";

export const GENERATION_QUEUE_NAME = "generation-jobs";

export const generationQueue = new Queue(GENERATION_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 10_000 },
    removeOnComplete: { age: 3600, count: 1000 },
    removeOnFail: { age: 24 * 3600, count: 2000 }
  }
});

