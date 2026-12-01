#!/usr/bin/env node
/**
 * Read-only scan of the current repo for mobile deep-link config (no engine).
 * Usage: node app-scan.mjs [--root /path/to/app] [--path /campaign/path]
 * Output: JSON on stdout; errors on stderr, exit 2 on usage errors.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
let root = process.cwd();
let campaignPath = "";

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--root" && args[i + 1]) {
    root = args[++i];
  } else if (args[i] === "--path" && args[i + 1]) {
    campaignPath = args[++i];
  } else if (args[i] === "--help" || args[i] === "-h") {
    console.error("Usage: app-scan.mjs [--root DIR] [--path /url/path]");
    process.exit(2);
  }
}

const IGNORE = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "Pods",
  "DerivedData",
  "android/.gradle",
  "ios/build",
]);

const GLOBS = [
  { kind: "ios-entitlements", suffix: ".entitlements" },
  { kind: "ios-plist", name: "Info.plist" },
  { kind: "android-manifest", name: "AndroidManifest.xml" },
  { kind: "expo-config", name: "app.json" },
  { kind: "expo-config", match: /^app\.config\.(js|ts|mjs|cjs)$/ },
];

function walk(dir, out, depth = 0) {
  if (depth > 12) return;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const ent of entries) {
    const rel = relative(root, join(dir, ent.name));
    if (IGNORE.has(ent.name) || rel.split("/").some((p) => IGNORE.has(p))) continue;
    const full = join(dir, ent.name);
    if (ent.isDirectory()) {
      walk(full, out, depth + 1);
      continue;
    }
    for (const g of GLOBS) {
      if (g.suffix && ent.name.endsWith(g.suffix)) out.push({ kind: g.kind, path: rel });
      else if (g.name && ent.name === g.name) out.push({ kind: g.kind, path: rel });
      else if (g.match?.test(ent.name)) out.push({ kind: g.kind, path: rel });
    }
    if (/^\+native-intent\.(ts|tsx|js)$/.test(ent.name))
      out.push({ kind: "expo-router-native-intent", path: rel });
    if (ent.name === "linking.ts" || ent.name === "linking.js")
      out.push({ kind: "rn-linking", path: rel });
  }
}

function readSnippet(path, patterns) {
  if (!existsSync(path)) return null;
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return null;
  }
  const hits = [];
  for (const { id, re } of patterns) {
    const m = text.match(re);
    if (m) hits.push({ id, sample: m[0].slice(0, 200) });
  }
  return hits.length ? { path: relative(root, path), hits } : null;
}

const files = [];
walk(root, files);

const patterns = [
  { id: "associated-domains", re: /applinks:[^\s<"']+|associated-domains/i },
  { id: "android-host", re: /android:host\s*=\s*["'][^"']+["']/ },
  { id: "auto-verify", re: /autoVerify\s*=\s*["']true["']/ },
  { id: "path-prefix", re: /android:pathPrefix|pathPrefix/i },
  { id: "expo-scheme", re: /"scheme"\s*:\s*"[^"]+"/ },
  { id: "expo-associated-domains", re: /associatedDomains|associated-domains/i },
];

const findings = [];
const seen = new Set();
for (const f of files) {
  const full = join(root, f.path);
  if (seen.has(full)) continue;
  seen.add(full);
  const snippet = readSnippet(full, patterns);
  if (snippet) findings.push({ ...f, ...snippet });
  else if (["ios-entitlements", "android-manifest", "expo-config"].includes(f.kind))
    findings.push({ ...f, note: "present; no quick pattern match (inspect manually)" });
}

let routeGuess = null;
if (campaignPath) {
  const seg = campaignPath.replace(/\?.*$/, "").split("#")[0].split("/").filter(Boolean);
  const candidates = [];
  for (const base of ["app", "src/app", "screens", "src/screens"]) {
    const dir = join(root, base);
    if (!existsSync(dir) || !seg.length) continue;
    const leaf = join(dir, ...seg) + ".tsx";
    const leafTs = join(dir, ...seg) + ".ts";
    const index = join(dir, ...seg, "index.tsx");
    for (const p of [leaf, leafTs, index]) {
      if (existsSync(p)) candidates.push(relative(root, p));
    }
  }
  routeGuess = { campaignPath, candidateFiles: [...new Set(candidates)].slice(0, 10) };
}

const stack =
  files.some((f) => f.kind.startsWith("expo")) ? "expo"
  : files.some((f) => f.path.includes("android") || f.kind === "android-manifest") ? "react-native"
  : files.some((f) => f.kind === "ios-entitlements") ? "ios-native"
  : files.length ? "unknown-mobile" : "none";

let looksLikeToolingOnly = false;
try {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  looksLikeToolingOnly =
    stack === "none" &&
    (pkg.name === "deep-link-doctor" || /diagnostic|doctor/i.test(pkg.description ?? ""));
} catch {
  /* no package.json */
}

const report = {
  scannedAt: new Date().toISOString(),
  root,
  detectedStack: stack,
  looksLikeToolingOnly,
  fileCount: files.length,
  files: files.slice(0, 50),
  configFindings: findings,
  routeGuess,
  limits: [
    "Does not validate entitlements against Apple/Google consoles.",
    "Route guess is heuristic; monorepos may need --root pointing at the app package.",
  ],
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);