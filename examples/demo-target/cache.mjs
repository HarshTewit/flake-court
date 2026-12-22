// A small cache with a background warm-up, used to try Flake Court in a minute without installing
// a real project. Its test has the classic flaky-test mistake: it waits on time, not on the warm-up.
export function createCache(loader) {
  const store = new Map();
  let warmed = false;
  return {
    async warm(keys) {
      for (const key of keys) {
        store.set(key, await loader(key));
      }
      warmed = true;
    },
    isWarm: () => warmed,
    get: (key) => store.get(key)
  };
}

/** A loader that does a little real work per key, so it slows down when the machine is busy. */
export function slowLoader(key) {
  return new Promise((resolve) => {
    setImmediate(() => {
      let hash = 0;
      for (let i = 0; i < 700_000; i += 1) hash = (hash * 31 + key.charCodeAt(i % key.length)) % 1_000_003;
      resolve(hash);
    });
  });
}
