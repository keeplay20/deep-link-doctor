import { existsSync } from "node:fs";
import { join } from "node:path";

export type ProjectProbe = { ok: true; root: string; hints: string[] } | { ok: false; reason: string };

const MARKERS = [
  "package.json",
  "app.json",
  "pubspec.yaml",
  ".git",
  "android",
  "ios",
  "App.tsx",
  "app.config.js",
  "app.config.ts",
];

export function probeProject(cwd: string, force = false): ProjectProbe {
  if (force) return { ok: true, root: cwd, hints: ["--force"] };

  const hints: string[] = [];
  for (const m of MARKERS) {
    if (existsSync(join(cwd, m))) hints.push(m);
  }

  if (hints.length === 0) {
    return {
      ok: false,
      reason:
        "This directory does not look like a project root (no package.json, .git, app.json, ios/, or android/).\n" +
        "Run from your app repo, use --cwd <path>, or pass --force to install anyway.",
    };
  }

  return { ok: true, root: cwd, hints };
}