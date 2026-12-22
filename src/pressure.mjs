// The pressure chamber: keeps every CPU core busy while a round runs, the way a crowded CI runner
// does. Most flaky tests only fail under load, so the court tries every test both ways.
import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";

const BUSY_LOOP = `
const { parentPort } = require("node:worker_threads");
let stop = false;
parentPort.on("message", () => { stop = true; });
function spin() {
  const until = Date.now() + 50;
  let x = 0;
  while (Date.now() < until) x += Math.sqrt(x + 1);
  if (!stop) setImmediate(spin); else process.exit(0);
}
spin();
`;

export function startPressure(workers = availableParallelism() * Number(process.env.COURT_PRESSURE_FACTOR ?? 3)) {
  const pool = Array.from({ length: workers }, () => new Worker(BUSY_LOOP, { eval: true }));
  return async function stopPressure() {
    await Promise.all(
      pool.map(
        (worker) =>
          new Promise((resolve) => {
            worker.once("exit", resolve);
            worker.postMessage("stop");
          })
      )
    );
  };
}
