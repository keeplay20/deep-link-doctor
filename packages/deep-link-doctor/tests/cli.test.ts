import { describe, expect, it } from "vitest";
import { runDiagnose } from "../src/commands/diagnose.ts";

describe("runDiagnose", () => {
  it("returns JSON and exit 0 for completed scan with fails", async () => {
    const code = await runDiagnose(["example.com", "--path", "/x", "--json"]);
    expect(code).toBe(0);
  });

  it("returns 2 for missing domain", async () => {
    expect(await runDiagnose(["--json"])).toBe(2);
  });
});