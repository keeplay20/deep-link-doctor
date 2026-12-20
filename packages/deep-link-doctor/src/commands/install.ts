import { readFileSync } from "node:fs";
import { join } from "node:path";
import { packageRoot, skillBundleDir } from "../lib/paths.js";
import { installOrUpdate } from "../install/copy.js";
import { readManifest } from "../install/manifest.js";
import { probeProject } from "../install/project.js";

function readPkgVersion(): string {
  return (JSON.parse(readFileSync(join(packageRoot(), "package.json"), "utf8")) as { version: string }).version;
}

export type CliFlags = { cwd?: string; yes: boolean; force: boolean };

function parseFlags(argv: string[]): CliFlags {
  const flags: CliFlags = { yes: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--yes") flags.yes = true;
    if (argv[i] === "--force") flags.force = true;
    if (argv[i] === "--cwd" && argv[i + 1]) flags.cwd = argv[++i];
  }
  return flags;
}

function printNextSteps(projectRoot: string): void {
  console.log("\nDeep Link Validator installed.\n");
  console.log("Next steps:");
  console.log(`  1. Open ${projectRoot} in Cursor.`);
  console.log('  2. In Agent chat: describe a broken Universal Link / App Link (or say "use deep-link-validator").');
  console.log("  3. Run infrastructure checks:");
  console.log("     npx deeplink-doctor-cli diagnose --from-project --path /your/path --json");
  console.log("  4. Optional: scan this repo for native linking config:");
  console.log("     node .cursor/skills/deep-link-validator/scripts/app-scan.mjs --path /your/path");
  console.log("\nHosted API is optional — set DEEPLINK_DOCTOR_API_URL only if you deploy Deep Link Doctor yourself.");
  console.log("Docs: .cursor/skills/deep-link-validator/INSTALL.md\n");
}

export async function runInstall(argv: string[]): Promise<number> {
  const flags = parseFlags(argv);
  const cwd = flags.cwd ?? process.cwd();
  const probe = probeProject(cwd, flags.force);
  if (!probe.ok) {
    console.error(probe.reason);
    return 2;
  }

  const skillDir = join(cwd, ".cursor/skills/deep-link-validator");
  const bundleDir = skillBundleDir();
  const existing = readManifest(skillDir);
  const version = readPkgVersion();

  try {
    const result = await installOrUpdate(
      {
        projectRoot: cwd,
        bundleDir,
        packageVersion: version,
        yes: flags.yes,
        force: flags.force,
        dryRun: false,
      },
      existing,
      "install",
    );
    console.log(`Installed deep-link-validator (package ${version})`);
    console.log(`  New: ${result.installed.length}  Updated: ${result.updated.length}  Skipped: ${result.skipped.length}`);
    if (result.skipped.length) {
      for (const s of result.skipped) console.log(`    skip ${s.path}: ${s.reason}`);
    }
    printNextSteps(cwd);
    return 0;
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    return 2;
  }
}

export async function runUpdate(argv: string[]): Promise<number> {
  const flags = parseFlags(argv);
  const cwd = flags.cwd ?? process.cwd();
  const probe = probeProject(cwd, flags.force);
  if (!probe.ok) {
    console.error(probe.reason);
    return 2;
  }

  const skillDir = join(cwd, ".cursor/skills/deep-link-validator");
  const existing = readManifest(skillDir);
  if (!existing) {
    console.error("No installation manifest found. Run: npx deeplink-doctor-cli install");
    return 2;
  }

  const version = readPkgVersion();
  if (existing.packageVersion === version && !flags.force) {
    console.log(`Skill already at package version ${version}.`);
    return 0;
  }

  const result = await installOrUpdate(
    {
      projectRoot: cwd,
      bundleDir: skillBundleDir(),
      packageVersion: version,
      yes: flags.yes,
      force: flags.force,
      dryRun: false,
    },
    existing,
    "update",
  );
  console.log(`Updated deep-link-validator to package ${version}`);
  console.log(`  New: ${result.installed.length}  Updated: ${result.updated.length}  Skipped: ${result.skipped.length}`);
  for (const s of result.skipped) console.log(`    skip ${s.path}: ${s.reason}`);
  return 0;
}