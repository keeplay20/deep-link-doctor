import { readFileSync } from "node:fs";
import { join } from "node:path";
import { packageRoot } from "../lib/paths.js";
import { readManifest } from "../install/manifest.js";
import { probeProject } from "../install/project.js";

function readPkgVersion(): string {
  return (JSON.parse(readFileSync(join(packageRoot(), "package.json"), "utf8")) as { version: string }).version;
}

export function runVersion(argv: string[]): number {
  let cwd = process.cwd();
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--cwd" && argv[i + 1]) cwd = argv[++i];
  }

  const pkg = readPkgVersion();
  console.log(`deeplink-doctor-cli package version: ${pkg}`);

  const probe = probeProject(cwd, true);
  if (!probe.ok) return 0;

  const manifest = readManifest(join(cwd, ".cursor/skills/deep-link-validator"));
  if (!manifest) {
    console.log("Installed skill: not found (run: npx deeplink-doctor-cli install)");
    return 0;
  }

  console.log(`Installed skill version: ${manifest.skillVersion} (package ${manifest.packageVersion})`);
  console.log(`Installed at: ${manifest.installedAt}`);
  if (manifest.packageVersion !== pkg) {
    console.log(`Update available: run npx deeplink-doctor-cli update`);
  }
  return 0;
}