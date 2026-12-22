// The night log in runs/: one numbered, timestamped line per thing the crew did, readable in the
// morning without opening any other file.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { redact } from "./safety.mjs";

const TIME_ZONE = process.env.COURT_TIME_ZONE ?? "Asia/Kolkata";

export function clock(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  })
    .format(date)
    .replace(",", "");
}

/** The night a moment belongs to: before noon counts as the night that started the evening before. */
export function nightOf(date = new Date()) {
  const local = new Date(date.toLocaleString("en-US", { timeZone: TIME_ZONE }));
  if (local.getHours() < 12) local.setDate(local.getDate() - 1);
  const pad = (n) => String(n).padStart(2, "0");
  return `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`;
}

export class NightLog {
  constructor(file) {
    this.file = file;
    mkdirSync(dirname(file), { recursive: true });
    this.count = existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((line) => line.startsWith("[")).length : 0;
  }

  write(tag, message) {
    this.count += 1;
    const line = `[${clock()}] #${String(this.count).padStart(4, "0")} ${tag.padEnd(9)} ${redact(message).replaceAll(/[\r\n]+/g, " ")}`;
    appendFileSync(this.file, `${line}\n`);
    console.log(line);
  }
}
