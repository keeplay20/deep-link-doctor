#!/usr/bin/env node
/** Pipe-friendly diagnose (no npm lifecycle noise). Usage: node run-diagnose.mjs <domain> --json */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const r = spawnSync(
  process.execPath,
  [join(here, "bin/deeplink-doctor-cli.js"), "diagnose", ...args],
  { cwd: here, stdio: "inherit", env: process.env },
);
process.exit(r.status === null ? 1 : r.status);