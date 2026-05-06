import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectMongo } from "./config/db.js";
import { startWorker } from "./jobs/worker.js";

async function main() {
  await connectMongo();

  const app = createApp();
  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Backend listening on ${env.API_BASE_URL}`);
  });

  if (env.START_WORKER) {
    // In production, prefer running workers as separate processes/containers.
    await startWorker();
  }
}

void main();

