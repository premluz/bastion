#!/usr/bin/env node
// STATE.md is read at the start of every session, so its size is a recurring token cost.
// `check` fails when it is over the cap; `archive` moves the oldest dated entries,
// verbatim, to STATE.archive.md until the file is back under the target.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_LINES = 400;
const MAX_BYTES = 70_000;
const TARGET_LINES = 250;
const TARGET_BYTES = 45_000;
const MIN_KEEP_ENTRIES = 8;
const ENTRY_HEADING = /^#{2,3} \d{4}-\d{2}-\d{2}\b/;
const ARCHIVE_HEADER =
  "# Bastion — State archive\n" +
  "Moved verbatim from STATE.md by `pnpm state:archive`. Not read at session start; grep it when history is needed.\n\n---\n\n";

const root = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = {
    state: resolve(root, "STATE.md"),
    archive: resolve(root, "STATE.archive.md"),
    dryRun: false,
  };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--dry-run") opts.dryRun = true;
    else if (rest[i] === "--state") opts.state = resolve(rest[++i] ?? "");
    else if (rest[i] === "--archive") opts.archive = resolve(rest[++i] ?? "");
    else throw new Error(`state-archive: unknown argument "${rest[i]}"`);
  }
  return { command, ...opts };
}

function measure(text) {
  return { lines: text.split("\n").length - 1, bytes: Buffer.byteLength(text) };
}

const isOver = (m, lines, bytes) => m.lines > lines || m.bytes > bytes;

// Unit of archiving is a dated `##`/`###` heading plus everything up to the next one.
// Anything before the first dated heading is the header and always stays.
function splitEntries(text) {
  const lines = text.split(/(?<=\n)/);
  const starts = [];
  lines.forEach((line, i) => {
    if (ENTRY_HEADING.test(line)) starts.push(i);
  });
  if (starts.length === 0) return { header: text, entries: [] };
  const header = lines.slice(0, starts[0]).join("");
  const entries = starts.map((start, n) => lines.slice(start, starts[n + 1] ?? lines.length).join(""));
  return { header, entries };
}

function planArchive(header, entries) {
  const total = measure(header + entries.join(""));
  let moved = 0;
  while (isOver(total, TARGET_LINES, TARGET_BYTES) && entries.length - moved > MIN_KEEP_ENTRIES) {
    const m = measure(entries[moved]);
    total.lines -= m.lines;
    total.bytes -= m.bytes;
    moved++;
  }
  return { moved, after: total };
}

function readRequired(path) {
  if (!existsSync(path)) throw new Error(`state-archive: ${path} does not exist`);
  return readFileSync(path, "utf8");
}

function runCheck(state) {
  const size = measure(readRequired(state));
  console.log(`STATE.md: ${size.lines} lines, ${size.bytes} bytes (cap ${MAX_LINES} lines / ${MAX_BYTES} bytes)`);
  if (!isOver(size, MAX_LINES, MAX_BYTES)) return 0;
  console.error("STATE.md is over the cap and is read at every session start. Run `pnpm state:archive`.");
  return 1;
}

function runArchive({ state, archive, dryRun }) {
  const original = readRequired(state);
  const before = measure(original);
  if (!isOver(before, MAX_LINES, MAX_BYTES)) {
    console.log(`STATE.md is within the cap (${before.lines} lines, ${before.bytes} bytes); nothing to archive.`);
    return 0;
  }
  const { header, entries } = splitEntries(original);
  const { moved, after } = planArchive(header, entries);
  if (moved === 0) {
    console.error(`state-archive: over the cap but only ${entries.length} dated entries; keeping at least ${MIN_KEEP_ENTRIES}. Trim by hand.`);
    return 1;
  }
  const movedText = entries.slice(0, moved).join("");
  const keptText = header + entries.slice(moved).join("");
  console.log(`${dryRun ? "Would archive" : "Archiving"} ${moved} of ${entries.length} entries: ${before.lines} → ${after.lines} lines.`);
  if (dryRun) return 0;
  const priorArchive = existsSync(archive) ? readFileSync(archive, "utf8") : ARCHIVE_HEADER;
  writeFileSync(archive, priorArchive + movedText);
  writeFileSync(state, keptText);
  verifyWrite({ state, archive, header, keptText, priorArchive, movedText, original });
  return 0;
}

function verifyWrite({ state, archive, header, keptText, priorArchive, movedText, original }) {
  const stateNow = readFileSync(state, "utf8");
  const archiveNow = readFileSync(archive, "utf8");
  const archiveOk = archiveNow === priorArchive + movedText;
  const noLoss = header + movedText + stateNow.slice(header.length) === original;
  if (!archiveOk || stateNow !== keptText || !noLoss) {
    throw new Error("state-archive: read-back verification failed; compare STATE.md with git before continuing");
  }
  console.log("Verified: archive + STATE.md reassemble to the original, nothing lost.");
}

try {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.command === "check") process.exitCode = runCheck(opts.state);
  else if (opts.command === "archive") process.exitCode = runArchive(opts);
  else throw new Error("usage: state-archive.mjs <check|archive> [--dry-run] [--state path] [--archive path]");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
