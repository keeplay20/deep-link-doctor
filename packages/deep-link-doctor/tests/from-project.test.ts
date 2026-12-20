import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  detectDiagnoseInputFromProject,
  hostFromApplinks,
  pickPrimaryDomain,
} from "../src/lib/from-project.ts";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "fixtures");

describe("from-project helpers", () => {
  it("parses applinks hosts", () => {
    expect(hostFromApplinks("applinks:links.example.com")).toBe("links.example.com");
    expect(hostFromApplinks("APPLINKS:www.example.com/path")).toBe("www.example.com");
  });

  it("prefers apex when multiple hosts", () => {
    expect(pickPrimaryDomain(["www.foo.com", "foo.com"])).toBe("foo.com");
  });
});

describe("detectDiagnoseInputFromProject", () => {
  it("reads Expo app.json", async () => {
    const r = await detectDiagnoseInputFromProject(join(fixtures, "expo-app"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stack).toBe("expo");
    expect(r.input.domain).toBe("links.fixture.test");
    expect(r.input.androidPackage).toBe("com.fixture.app");
    expect(r.input.iosAppId).toBeUndefined();
  });

  it("reads bare RN entitlements and AndroidManifest", async () => {
    const r = await detectDiagnoseInputFromProject(join(fixtures, "rn-bare"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.input.domain).toBe("bare.fixture.test");
    expect(r.input.androidPackage).toBe("com.bare.fixture");
    expect(r.input.iosAppId).toBe("Z9X8Y7W6V5.com.bare.fixture");
  });
});