import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export type FileRecord = { upstreamSha256: string; installedSha256: string };
export type Manifest = {
  packageVersion: string;
  skillVersion: string;
  installedAt: string;
  tool: "cursor";
  files: Record<string, FileRecord>;
};

export function sha256File(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

export function readManifest(skillDir: string): Manifest | null {
  const p = join(skillDir, ".deep-link-doctor-manifest.json");
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8")) as Manifest;
}

export function writeManifest(skillDir: string, manifest: Manifest): void {
  writeFileSync(join(skillDir, ".deep-link-doctor-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}