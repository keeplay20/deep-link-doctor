import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { runDiagnose } from "../src/commands/diagnose.ts";

const expoFixture = join(dirname(fileURLToPath(import.meta.url)), "fixtures/expo-app");

describe("runDiagnose", () => {
  it("returns JSON and exit 0 for completed scan with fails", async () => {
    const code = await runDiagnose(["example.com", "--path", "/x", "--json"]);
    expect(code).toBe(0);
  });

  it("returns 2 for missing domain", async () => {
    expect(await runDiagnose(["--json"])).toBe(2);
  });

  it("diagnoses from project with --from-project", async () => {
    const code = await runDiagnose(["--from-project", "--cwd", expoFixture, "--json"]);
    expect(code).toBe(0);
  });

  it("returns stable JSON for validation errors", async () => {
    const logs: string[] = [];
    const spy = vi.spyOn(console, "log").mockImplementation((s) => {
      logs.push(String(s));
    });
    expect(await runDiagnose(["not a valid domain", "--json"])).toBe(2);
    spy.mockRestore();
    const body = JSON.parse(logs[0]!);
    expect(body).toEqual({
      error: "Invalid input",
      issues: [{ path: ["domain"], message: "Enter a valid domain such as example.com" }],
    });
  });
});