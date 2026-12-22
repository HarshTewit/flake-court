import assert from "node:assert/strict";
import { test } from "node:test";
import { inside, redact, sittingNumber, withoutSecrets } from "../src/safety.mjs";

test("inside refuses paths that leave the folder", () => {
  assert.equal(inside("/srv/court", "runs/a.md"), "/srv/court/runs/a.md");
  assert.throws(() => inside("/srv/court", "../etc/passwd"));
  assert.throws(() => inside("/srv/court", "/etc/passwd"));
});

test("secrets stay out of the target's environment", () => {
  const env = withoutSecrets({ PATH: "/bin", GEMINI_API_KEY: "x", GITHUB_TOKEN: "y", HOME: "/h" });
  assert.deepEqual(env, { PATH: "/bin", HOME: "/h" });
});

test("redact masks key values and key shapes", () => {
  const text = redact("key=supersecretvalue and AIza" + "B".repeat(35), { GEMINI_API_KEY: "supersecretvalue" });
  assert.equal(text, "key=[redacted] and [redacted]");
});

test("a sitting is a whole number from 0 up", () => {
  assert.equal(sittingNumber("3"), 3);
  assert.throws(() => sittingNumber(-1));
  assert.throws(() => sittingNumber("../x"));
});
