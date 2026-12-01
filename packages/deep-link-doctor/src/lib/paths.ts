import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Published package root (contains skill/ and package.json name deeplink-doctor-cli). */
export function packageRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (;;) {
    const pkgPath = join(dir, "package.json");
    if (existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { name?: string };
        if (pkg.name === "deeplink-doctor-cli") return dir;
      } catch {
        /* continue walking */
      }
    }
    const parent = dirname(dir);
    if (parent === dir) throw new Error("Could not resolve deeplink-doctor-cli package root");
    dir = parent;
  }
}

export function skillBundleDir(): string {
  return join(packageRoot(), "skill");
}

export const SKILL_DIR = ".cursor/skills/deep-link-validator";
export const MANIFEST_NAME = ".deep-link-doctor-manifest.json";