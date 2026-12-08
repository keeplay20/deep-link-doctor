#!/usr/bin/env node
/**
 * Sync canonical assets into packages/deep-link-doctor for npm publish.
 * Usage: node scripts/sync-package-assets.mjs [--check]
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PKG = join(ROOT, "packages/deep-link-doctor");
const CHECK = process.argv.includes("--check");

const SYNC = [
  { from: join(ROOT, "src/engine"), to: join(PKG, "engine"), label: "engine" },
  {
    from: join(ROOT, ".cursor/skills/deep-link-validator"),
    to: join(PKG, "skill"),
    label: "skill",
    ignore: new Set([".deep-link-doctor-manifest.json"]),
  },
];

function listFiles(dir, base = dir, ignore = new Set()) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (ignore.has(name)) continue;
    const full = join(dir, name);
    const rel = relative(base, full);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...listFiles(full, base, ignore));
    else out.push(rel);
  }
  return out.sort();
}

function shaFile(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function fingerprintTree(dir, ignore = new Set()) {
  const files = listFiles(dir, dir, ignore);
  const map = {};
  for (const f of files) map[f] = shaFile(join(dir, f));
  return map;
}

function syncDir({ from, to, ignore = new Set() }) {
  mkdirSync(dirname(to), { recursive: true });
  if (existsSync(to)) rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  cpSync(from, to, {
    recursive: true,
    filter: (src) => {
      const rel = relative(from, src);
      if (!rel) return true;
      const base = rel.split(/[/\\]/).pop();
      return !ignore.has(base);
    },
  });
}

/** Node ESM in the publishable package: add .js to relative imports (synced copy only; not src/engine). */
function patchEngineEsmImports(engineDir) {
  for (const rel of listFiles(engineDir)) {
    if (!rel.endsWith(".ts")) continue;
    const p = join(engineDir, rel);
    let text = readFileSync(p, "utf8");
    text = text.replace(/from "(\.\.?\/[^"]+)";/g, (_, spec) => {
      if (spec.endsWith(".js")) return `from "${spec}";`;
      return `from "${spec}.js";`;
    });
    writeFileSync(p, text);
  }
}

function diffFingerprints(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const drift = [];
  for (const k of [...keys].sort()) {
    if (a[k] !== b[k]) drift.push(k);
  }
  return drift;
}

const LICENSE_SRC = join(ROOT, "LICENSE");
const LICENSE_DST = join(PKG, "LICENSE");

function syncLicense() {
  if (!existsSync(LICENSE_SRC)) {
    console.error(`Missing LICENSE at ${LICENSE_SRC}`);
    return false;
  }
  cpSync(LICENSE_SRC, LICENSE_DST);
  console.log(`[synced] LICENSE -> ${relative(ROOT, LICENSE_DST)}`);
  return true;
}

function checkLicense() {
  if (!existsSync(LICENSE_SRC)) {
    console.error(`Missing LICENSE at ${LICENSE_SRC}`);
    return false;
  }
  if (!existsSync(LICENSE_DST) || shaFile(LICENSE_SRC) !== shaFile(LICENSE_DST)) {
    console.error("[drift] LICENSE: out of sync. Run: npm run sync:package");
    return false;
  }
  console.log("[ok] LICENSE");
  return true;
}

let exitCode = 0;
if (CHECK) {
  if (!checkLicense()) exitCode = 1;
} else if (!syncLicense()) {
  exitCode = 1;
}

for (const spec of SYNC) {
  if (!existsSync(spec.from)) {
    console.error(`Missing source for ${spec.label}: ${spec.from}`);
    exitCode = 1;
    continue;
  }
  if (CHECK) {
    let src = fingerprintTree(spec.from, spec.ignore ?? new Set());
    let dst = existsSync(spec.to) ? fingerprintTree(spec.to, spec.ignore ?? new Set()) : {};
    if (spec.label === "engine") {
      const tmp = join(PKG, ".sync-check-engine");
      if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
      mkdirSync(tmp, { recursive: true });
      cpSync(spec.from, tmp, { recursive: true });
      patchEngineEsmImports(tmp);
      src = fingerprintTree(tmp, spec.ignore ?? new Set());
      rmSync(tmp, { recursive: true, force: true });
    }
    const drift = diffFingerprints(src, dst);
    if (drift.length) {
      console.error(`[drift] ${spec.label}: ${drift.length} file(s) out of sync. Run: npm run sync:package`);
      for (const f of drift.slice(0, 20)) console.error(`  - ${f}`);
      if (drift.length > 20) console.error(`  ... and ${drift.length - 20} more`);
      exitCode = 1;
    } else {
      console.log(`[ok] ${spec.label}`);
    }
  } else {
    syncDir(spec);
    if (spec.label === "engine") patchEngineEsmImports(spec.to);
    console.log(`[synced] ${spec.label} -> ${relative(ROOT, spec.to)}`);
  }
}

process.exit(exitCode);