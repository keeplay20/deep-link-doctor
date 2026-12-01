#!/usr/bin/env node
/**
 * Run diagnostics with only JSON on stdout (safe to pipe to jq).
 * Skips npm lifecycle lines from `npm run diagnose`.
 *
 * Usage (repo root):
 *   node scripts/diagnose.mjs <domain> [--json] [--ios ...] ...
 */
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const pkg = join(root, "packages/deep-link-doctor");
const builtCli = join(pkg, "dist/src/cli.js");

function run(cmd, argv, cwd) {
  const r = spawnSync(cmd, argv, { cwd, stdio: "inherit", env: process.env });
  process.exit(r.status === null ? 1 : r.status);
}

if (existsSync(builtCli)) {
  run(process.execPath, [join(pkg, "bin/deeplink-doctor-cli.js"), "diagnose", ...args], pkg);
} else {
  run(join(root, "node_modules/.bin/tsx"), [join(root, "src/cli/index.ts"), ...args], root);
}