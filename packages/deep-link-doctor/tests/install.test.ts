import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { installOrUpdate } from "../src/install/copy.ts";
import { readManifest } from "../src/install/manifest.ts";
import { probeProject } from "../src/install/project.ts";
import { skillBundleDir } from "../src/lib/paths.ts";

describe("probeProject", () => {
  it("rejects empty temp without force", () => {
    const dir = mkdtempSync(join(tmpdir(), "dld-"));
    expect(probeProject(dir).ok).toBe(false);
    rmSync(dir, { recursive: true });
  });

  it("accepts package.json", () => {
    const dir = mkdtempSync(join(tmpdir(), "dld-"));
    writeFileSync(join(dir, "package.json"), "{}");
    expect(probeProject(dir).ok).toBe(true);
    rmSync(dir, { recursive: true });
  });
});

describe("installOrUpdate", () => {
  let projectRoot: string;
  const bundleDir = skillBundleDir();

  beforeEach(() => {
    projectRoot = mkdtempSync(join(tmpdir(), "dld-app-"));
    writeFileSync(join(projectRoot, "package.json"), JSON.stringify({ name: "fixture-app" }));
  });

  afterEach(() => {
    rmSync(projectRoot, { recursive: true, force: true });
  });

  it("installs skill files and manifest", async () => {
    const result = await installOrUpdate(
      {
        projectRoot,
        bundleDir,
        packageVersion: "0.2.0-test",
        yes: true,
        force: false,
        dryRun: false,
      },
      null,
      "install",
    );
    expect(result.installed.length).toBeGreaterThan(0);
    const manifest = readManifest(join(projectRoot, ".cursor/skills/deep-link-validator"));
    expect(manifest?.packageVersion).toBe("0.2.0-test");
    expect(readFileSync(join(projectRoot, ".cursor/skills/deep-link-validator/SKILL.md"), "utf8")).toContain(
      "deep-link-validator",
    );
  });

  it("preserves customized files on update", async () => {
    await installOrUpdate(
      {
        projectRoot,
        bundleDir,
        packageVersion: "0.2.0",
        yes: true,
        force: false,
        dryRun: false,
      },
      null,
      "install",
    );
    const skillDir = join(projectRoot, ".cursor/skills/deep-link-validator");
    const reference = join(skillDir, "reference.md");
    writeFileSync(reference, "# USER CUSTOM CONTENT\n");
    const manifest = readManifest(skillDir)!;

    const result = await installOrUpdate(
      {
        projectRoot,
        bundleDir,
        packageVersion: "0.2.1",
        yes: true,
        force: false,
        dryRun: false,
      },
      manifest,
      "update",
    );
    expect(result.skipped.some((s) => s.path === "reference.md")).toBe(true);
    expect(readFileSync(reference, "utf8")).toContain("USER CUSTOM");
  });
});