import { createCache, slowLoader } from "../cache.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const tests = {
  "a new cache is cold": () => {
    const cache = createCache(slowLoader);
    if (cache.isWarm()) throw new Error("expected a cold cache");
  },
  "warm-up fills every key": async () => {
    const cache = createCache(slowLoader);
    const keys = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"];
    cache.warm(keys);
    await sleep(25); // waits on time instead of on the warm-up
    if (!cache.isWarm()) throw new Error("cache was not warm after 25 ms");
    for (const key of keys) if (cache.get(key) === undefined) throw new Error(`missing ${key}`);
  }
};
