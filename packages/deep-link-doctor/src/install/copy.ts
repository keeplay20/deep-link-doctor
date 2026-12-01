import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { createInterface } from "node:readline";
import { join, relative } from "node:path";
import type { Manifest } from "./manifest.js";
import { sha256File, writeManifest } from "./manifest.js";

export type InstallOptions = {
  projectRoot: string;
  bundleDir: string;
  packageVersion: string;
  yes: boolean;
  force: boolean;
  dryRun: boolean;
};

export type InstallResult = {
  installed: string[];
  skipped: { path: string; reason: string }[];
  updated: string[];
};

function listBundleFiles(bundleDir: string, base = bundleDir): string[] {
  const out: string[] = [];
  for (const name of readdirSync(bundleDir)) {
    if (name === ".deep-link-doctor-manifest.json") continue;
    const full = join(bundleDir, name);
    const rel = relative(base, full);
    if (statSync(full).isDirectory()) out.push(...listBundleFiles(full, base));
    else out.push(rel);
  }
  return out.sort();
}

async function confirmAsync(message: string, yes: boolean): Promise<boolean> {
  if (yes) return true;
  if (!process.stdin.isTTY) {
    console.error(message);
    console.error("Re-run with --yes to confirm.");
    return false;
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise<string>((resolve) => {
    rl.question(`${message} [y/N] `, (a) => {
      rl.close();
      resolve(a);
    });
  });
  const t = answer.trim().toLowerCase();
  return t === "y" || t === "yes";
}

export async function installOrUpdate(
  opts: InstallOptions,
  existing: Manifest | null,
  mode: "install" | "update",
): Promise<InstallResult> {
  const skillDir = join(opts.projectRoot, ".cursor/skills/deep-link-validator");
  const files = listBundleFiles(opts.bundleDir);
  const result: InstallResult = { installed: [], skipped: [], updated: [] };

  const hasContent =
    existsSync(skillDir) &&
    readdirSync(skillDir).some((f) => f !== ".deep-link-doctor-manifest.json");

  if (mode === "install" && hasContent && !existing && !opts.force) {
    const ok = await confirmAsync(`Skill files already exist at ${skillDir}. Overwrite/merge?`, opts.yes);
    if (!ok) throw new Error("Installation cancelled.");
  }

  if (!opts.dryRun) mkdirSync(skillDir, { recursive: true });

  const nextFiles: Manifest["files"] = {};

  for (const rel of files) {
    const src = join(opts.bundleDir, rel);
    const dest = join(skillDir, rel);
    const upstreamSha = sha256File(src);
    const hadPrior = Boolean(existing?.files[rel]);

    if (existsSync(dest) && existing?.files[rel] && !opts.force) {
      const currentSha = sha256File(dest);
      const rec = existing.files[rel];
      const customized =
        currentSha !== rec.installedSha256 && currentSha !== rec.upstreamSha256 && currentSha !== upstreamSha;
      if (customized) {
        result.skipped.push({ path: rel, reason: "customized since last install" });
        nextFiles[rel] = { upstreamSha256: upstreamSha, installedSha256: currentSha };
        continue;
      }
      if (currentSha === upstreamSha) {
        result.skipped.push({ path: rel, reason: "already up to date" });
        nextFiles[rel] = { upstreamSha256: upstreamSha, installedSha256: currentSha };
        continue;
      }
    }

    if (opts.dryRun) {
      if (hadPrior) result.updated.push(rel);
      else result.installed.push(rel);
      nextFiles[rel] = { upstreamSha256: upstreamSha, installedSha256: upstreamSha };
      continue;
    }

    mkdirSync(join(dest, ".."), { recursive: true });
    cpSync(src, dest);
    const installedSha = sha256File(dest);
    nextFiles[rel] = { upstreamSha256: upstreamSha, installedSha256: installedSha };
    if (hadPrior) result.updated.push(rel);
    else result.installed.push(rel);
  }

  if (!opts.dryRun) {
    writeManifest(skillDir, {
      packageVersion: opts.packageVersion,
      skillVersion: opts.packageVersion,
      installedAt: new Date().toISOString(),
      tool: "cursor",
      files: nextFiles,
    });
  }

  return result;
}