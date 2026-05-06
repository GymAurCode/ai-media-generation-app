import { Worker } from "bullmq";
import { redis } from "../config/redis.js";
import { GENERATION_QUEUE_NAME } from "./queue.js";
import { processGenerationJob, type GenerationJobData } from "./workflows/generationWorkflow.js";

let worker: Worker<GenerationJobData> | null = null;

export async function startWorker() {
  if (worker) return;
  worker = new Worker<GenerationJobData>(
    GENERATION_QUEUE_NAME,
    async (job) => {
      await processGenerationJob(job.data);
    },
    {
      connection: redis,
      concurrency: 4
    }
  );

  worker.on("failed", (job, err) => {
    // eslint-disable-next-line no-console
    console.error("Job failed", {
      jobId: job?.id,
      name: job?.name,
      data: job?.data,
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });
  });

  worker.on("error", (err) => {
    // eslint-disable-next-line no-console
    console.error("Worker error", err);
  });
}

