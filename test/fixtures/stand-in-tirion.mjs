#!/usr/bin/env node
// A stand-in for Tirion, for this repository's own tests only: it makes the one known fix to the
// demo target (await the warm-up instead of sleeping) in the folder it is started in, and answers
// in Tirion's result-json shape. The real night shift runs the real Tirion.
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("tests/cache-checks.mjs", `file://${process.cwd()}/`);
const source = readFileSync(file, "utf8");
writeFileSync(file, source.replace("cache.warm(keys);\n    await sleep(25); // waits on time instead of on the warm-up", "await cache.warm(keys);"));
console.log(JSON.stringify({ final_text: "The test slept 25 ms instead of awaiting warm(); it now awaits it.", outcome: "completed", usage: {} }));
