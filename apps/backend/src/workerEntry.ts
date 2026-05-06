import { connectMongo } from "./config/db.js";
import { startWorker } from "./jobs/worker.js";

async function main() {
  await connectMongo();
  await startWorker();
  // eslint-disable-next-line no-console
  console.log("Worker started");
}

void main();

