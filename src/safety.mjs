// Small guards used wherever outside input meets the file system, a child process or the log.
import { isAbsolute, relative, resolve } from "node:path";

/** Resolve `candidate` against `base` and refuse anything that lands outside `base`. */
export function inside(base, candidate) {
  const root = resolve(base);
  const full = resolve(root, candidate);
  const rel = relative(root, full);
  if (rel === "" || (!rel.startsWith("..") && !isAbsolute(rel))) return full;
  throw new Error(`refused a path outside ${root}`);
}

const SECRET_NAME = /(KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)/i;

/** The environment for code the court runs but does not trust with keys: the target's install and tests. */
export function withoutSecrets(env = process.env) {
  return Object.fromEntries(Object.entries(env).filter(([name]) => !SECRET_NAME.test(name)));
}

const SECRET_SHAPES = [/AIza[0-9A-Za-z_-]{30,}/g, /gh[pousr]_[0-9A-Za-z]{30,}/g, /sk-[0-9A-Za-z_-]{20,}/g];

/** Mask anything that looks like a key, and the values of secret variables, before text is logged. */
export function redact(text, env = process.env) {
  let out = String(text);
  for (const [name, value] of Object.entries(env)) {
    if (SECRET_NAME.test(name) && value && value.length >= 8) out = out.split(value).join("[redacted]");
  }
  for (const shape of SECRET_SHAPES) out = out.replace(shape, "[redacted]");
  return out;
}

/** A sitting number from outside: a whole number from 0 up, or an error. */
export function sittingNumber(value) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error("sitting must be a whole number from 0 up");
  return n;
}
