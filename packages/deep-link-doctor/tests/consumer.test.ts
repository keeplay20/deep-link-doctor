import { execSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { fileURLToPath } from "node:url";
const REPO_ROOT = join(fileURLToPath(new URL("../../..", import.meta.url)));
const PKG_DIR = join(REPO_ROOT, "packages/deep-link-doctor");

describe("consumer project (fixture app)", () => {
  it("install via built CLI and diagnose with JSON", () => {
    const fixture = mkdtempSync(join(tmpdir(), "dld-expo-fixture-"));
    mkdirSync(join(fixture, "app"), { recursive: true });
    writeFileSync(
      join(fixture, "package.json"),
      JSON.stringify({ name: "expo-fixture", private: true }),
    );
    writeFileSync(join(fixture, "app.json"), JSON.stringify({ expo: { name: "Fixture" } }));

    const cli = join(PKG_DIR, "dist/src/cli.js");
    if (!existsSync(cli)) throw new Error("Run npm run build:package before consumer test");

    execSync(`node "${cli}" install --cwd "${fixture}" --yes`, { stdio: "pipe" });

    const skill = join(fixture, ".cursor/skills/deep-link-validator/SKILL.md");
    expect(existsSync(skill)).toBe(true);
    expect(readFileSync(skill, "utf8")).toMatch(/deep-link-validator/i);

    const manifest = JSON.parse(
      readFileSync(join(fixture, ".cursor/skills/deep-link-validator/.deep-link-doctor-manifest.json"), "utf8"),
    );
    expect(manifest.skillVersion).toBeTruthy();

    const out = execSync(`node "${cli}" diagnose example.com --path /tabs/home --json`, {
      encoding: "utf8",
    });
    expect(out.trim().startsWith("{")).toBe(true);
    const report = JSON.parse(out);
    expect(report.domain).toBe("example.com");
    expect(report.results.length).toBeGreaterThan(0);

    const scanScript = join(fixture, ".cursor/skills/deep-link-validator/scripts/app-scan.mjs");
    const scan = execSync(`node "${scanScript}" --path /tabs/home`, { encoding: "utf8", cwd: fixture });
    const scanJson = JSON.parse(scan);
    expect(scanJson.detectedStack).toBe("expo");

    rmSync(fixture, { recursive: true, force: true });
  });
});