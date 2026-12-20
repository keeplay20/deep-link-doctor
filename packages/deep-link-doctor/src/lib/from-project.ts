import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { DiagnoseInputRaw } from "../../engine/types.js";
import { probeProject } from "../install/project.js";

export type ProjectDetectResult =
  | {
      ok: true;
      root: string;
      stack: "expo" | "react-native" | "unknown";
      sources: string[];
      input: DiagnoseInputRaw;
      notes: string[];
    }
  | { ok: false; reason: string };

const IGNORE = new Set(["node_modules", ".git", "dist", "build", ".next", "Pods", "DerivedData"]);

function deepGet(obj: unknown, ...keys: string[]): unknown {
  let cur: unknown = obj;
  for (const k of keys) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string").map((s) => s.trim()).filter(Boolean);
}

/** applinks:host → hostname for diagnose */
export function hostFromApplinks(entry: string): string | undefined {
  const t = entry.trim();
  const m = /^applinks:(.+)$/i.exec(t);
  if (!m) return undefined;
  const rest = m[1]!.replace(/\/.*$/, "").trim();
  return rest || undefined;
}

export function pickPrimaryDomain(candidates: string[]): string | undefined {
  const hosts = [...new Set(candidates.map((h) => h.toLowerCase()))];
  if (hosts.length === 0) return undefined;
  if (hosts.length === 1) return hosts[0];
  const withoutWww = hosts.find((h) => !h.startsWith("www."));
  return withoutWww ?? hosts[0];
}

function hostsFromExpoIntentFilters(filters: unknown): string[] {
  if (!Array.isArray(filters)) return [];
  const hosts: string[] = [];
  for (const f of filters) {
    if (f == null || typeof f !== "object") continue;
    const data = (f as { data?: unknown }).data;
    const rows = Array.isArray(data) ? data : data != null ? [data] : [];
    for (const row of rows) {
      if (row == null || typeof row !== "object") continue;
      const host = (row as { host?: unknown }).host;
      const scheme = (row as { scheme?: unknown }).scheme;
      if (typeof host === "string" && host.trim()) {
        if (scheme === undefined || scheme === "https" || scheme === "http") hosts.push(host.trim());
      }
    }
  }
  return hosts;
}

function mergeExpoConfig(base: Record<string, unknown>, overlay: Record<string, unknown>): Record<string, unknown> {
  const out = { ...base, ...overlay };
  const bExpo = deepGet(base, "expo");
  const oExpo = deepGet(overlay, "expo");
  if (bExpo && typeof bExpo === "object" && oExpo && typeof oExpo === "object") {
    out.expo = { ...(bExpo as object), ...(oExpo as object) };
  }
  return out;
}

async function loadExpoStaticConfig(root: string): Promise<{ config: Record<string, unknown> | null; sources: string[] }> {
  const sources: string[] = [];
  let config: Record<string, unknown> | null = null;

  const appJson = join(root, "app.json");
  if (existsSync(appJson)) {
    try {
      config = JSON.parse(readFileSync(appJson, "utf8")) as Record<string, unknown>;
      sources.push("app.json");
    } catch {
      /* ignore */
    }
  }

  for (const name of ["app.config.mjs", "app.config.cjs", "app.config.js"]) {
    const p = join(root, name);
    if (!existsSync(p)) continue;
    try {
      const mod = (await import(pathToFileURL(p).href)) as { default?: unknown };
      const exp = mod.default ?? mod;
      const resolved =
        typeof exp === "function"
          ? await (exp as (ctx: { config: Record<string, unknown> }) => Promise<unknown> | unknown)({
              config: config ?? {},
            })
          : exp;
      if (resolved && typeof resolved === "object") {
        config = mergeExpoConfig(config ?? {}, resolved as Record<string, unknown>);
        sources.push(name);
      }
    } catch {
      /* dynamic config optional */
    }
  }

  const appConfigTs = join(root, "app.config.ts");
  if (existsSync(appConfigTs) && !sources.some((s) => s.startsWith("app.config"))) {
    sources.push("app.config.ts (regex only)");
    const text = readFileSync(appConfigTs, "utf8");
    if (config == null) config = {};
    patchFromConfigText(config, text);
  }

  return { config, sources };
}

function patchFromConfigText(config: Record<string, unknown>, text: string): void {
  const expo =
    deepGet(config, "expo") && typeof deepGet(config, "expo") === "object"
      ? (deepGet(config, "expo") as Record<string, unknown>)
      : ({} as Record<string, unknown>);
  if (!config.expo) config.expo = expo;

  const bundle = text.match(/bundleIdentifier\s*:\s*['"]([^'"]+)['"]/);
  if (bundle) {
    const ios =
      expo.ios && typeof expo.ios === "object" ? (expo.ios as Record<string, unknown>) : ({} as Record<string, unknown>);
    if (!ios.bundleIdentifier) ios.bundleIdentifier = bundle[1];
    expo.ios = ios;
  }

  const pkg = text.match(/package\s*:\s*['"]([^'"]+)['"]/);
  if (pkg) {
    const android =
      expo.android && typeof expo.android === "object"
        ? (expo.android as Record<string, unknown>)
        : ({} as Record<string, unknown>);
    if (!android.package) android.package = pkg[1];
    expo.android = android;
  }

  const scheme = text.match(/scheme\s*:\s*['"]([^'"]+)['"]/);
  if (scheme && !expo.scheme) expo.scheme = scheme[1];

  const assoc = [...text.matchAll(/associatedDomains\s*:\s*\[([\s\S]*?)\]/g)];
  for (const m of assoc) {
    const domains = [...m[1]!.matchAll(/['"](applinks:[^'"]+)['"]/g)].map((x) => x[1]!);
    if (domains.length) {
      const ios =
        expo.ios && typeof expo.ios === "object" ? (expo.ios as Record<string, unknown>) : ({} as Record<string, unknown>);
      const existing = asStringArray(ios.associatedDomains);
      ios.associatedDomains = [...new Set([...existing, ...domains])];
      expo.ios = ios;
    }
  }

  const hostHits = [...text.matchAll(/host\s*:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);
  if (hostHits.length) {
    const android =
      expo.android && typeof expo.android === "object"
        ? (expo.android as Record<string, unknown>)
        : ({} as Record<string, unknown>);
    if (!android.intentFilters) {
      android.intentFilters = [{ action: "VIEW", data: hostHits.map((host) => ({ scheme: "https", host })) }];
    }
    expo.android = android;
  }
}

function findFiles(root: string, match: (rel: string, name: string) => boolean, depth = 0, out: string[] = []): string[] {
  if (depth > 8) return out;
  let entries;
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const ent of entries) {
    if (IGNORE.has(ent.name)) continue;
    const full = join(root, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "android" || ent.name === "ios" || depth < 4) findFiles(full, match, depth + 1, out);
      continue;
    }
    const rel = full.slice(root.length + 1);
    if (match(rel, ent.name)) out.push(full);
  }
  return out;
}

function parseEntitlements(path: string): { domains: string[]; bundleId?: string } {
  const text = readFileSync(path, "utf8");
  const domains = [...text.matchAll(/<string>\s*(applinks:[^<]+)\s*<\/string>/gi)].map((m) => m[1]!.trim());
  return { domains };
}

function parseAndroidManifest(path: string): { packageName?: string; hosts: string[] } {
  const text = readFileSync(path, "utf8");
  const packageName = text.match(/<manifest[^>]*\spackage=["']([^"']+)["']/)?.[1];
  const hosts = [
    ...text.matchAll(/android:host=["']([^"']+)["']/g),
    ...text.matchAll(/host=["']([^"']+)["']/g),
  ].map((m) => m[1]!.trim());
  return { packageName, hosts: [...new Set(hosts)] };
}

function readFirstPbxproj(root: string): string | undefined {
  const pbx = findFiles(join(root, "ios"), (_, name) => name.endsWith(".pbxproj"), 0, [])[0];
  if (!pbx) return undefined;
  return readFileSync(pbx, "utf8");
}

function iosTeamIdFromPbxproj(text: string | undefined): string | undefined {
  if (!text) return undefined;
  return text.match(/DEVELOPMENT_TEAM\s*=\s*([A-Z0-9]{10})\s*;/)?.[1];
}

function bundleIdFromPbxproj(text: string | undefined): string | undefined {
  if (!text) return undefined;
  return text.match(/PRODUCT_BUNDLE_IDENTIFIER\s*=\s*([^;\s]+)\s*;/)?.[1]?.trim();
}

function bundleIdFromPlist(root: string): string | undefined {
  const plist = findFiles(join(root, "ios"), (_, name) => name === "Info.plist", 0, [])[0];
  if (!plist) return undefined;
  const text = readFileSync(plist, "utf8");
  return text.match(/<key>CFBundleIdentifier<\/key>\s*<string>([^<]+)<\/string>/)?.[1]?.trim();
}

function shaFromEas(root: string): string[] {
  const easPath = join(root, "eas.json");
  if (!existsSync(easPath)) return [];
  const text = readFileSync(easPath, "utf8");
  return [...text.matchAll(/["']([A-F0-9]{2}(?::[A-F0-9]{2}){31})["']/gi)].map((m) => m[1]!);
}

function factsFromExpoConfig(config: Record<string, unknown>): {
  domainHosts: string[];
  iosBundle?: string;
  androidPackage?: string;
} {
  const expo = deepGet(config, "expo");
  const root = expo && typeof expo === "object" ? (expo as Record<string, unknown>) : config;

  const iosBundle =
    (deepGet(root, "ios", "bundleIdentifier") as string | undefined) ??
    (deepGet(config, "ios", "bundleIdentifier") as string | undefined);

  const androidPackage =
    (deepGet(root, "android", "package") as string | undefined) ??
    (deepGet(config, "android", "package") as string | undefined);

  const assoc = [
    ...asStringArray(deepGet(root, "ios", "associatedDomains")),
    ...asStringArray(deepGet(config, "associatedDomains")),
    ...asStringArray(deepGet(root, "associatedDomains")),
  ];

  const domainHosts = [
    ...assoc.map((d) => hostFromApplinks(d)).filter((h): h is string => Boolean(h)),
    ...hostsFromExpoIntentFilters(deepGet(root, "android", "intentFilters")),
  ];

  return { domainHosts, iosBundle, androidPackage };
}

function detectStack(root: string, expoSources: string[]): "expo" | "react-native" | "unknown" {
  if (expoSources.length > 0) return "expo";
  if (existsSync(join(root, "android")) || existsSync(join(root, "ios"))) return "react-native";
  return "unknown";
}

/**
 * Read mobile project files and build diagnose input (domain, iOS app id, Android package, optional SHA-256).
 */
export async function detectDiagnoseInputFromProject(cwd: string): Promise<ProjectDetectResult> {
  const probe = probeProject(cwd, false);
  if (!probe.ok) return { ok: false, reason: probe.reason };

  const root = probe.root;
  const sources: string[] = [];
  const notes: string[] = [];

  const { config: expoConfig, sources: expoSources } = await loadExpoStaticConfig(root);
  sources.push(...expoSources);

  const domainHosts: string[] = [];
  let iosBundle: string | undefined;
  let androidPackage: string | undefined;

  if (expoConfig) {
    const f = factsFromExpoConfig(expoConfig);
    domainHosts.push(...f.domainHosts);
    iosBundle = f.iosBundle;
    androidPackage = f.androidPackage;
  }

  const entPaths = findFiles(root, (_, name) => name.endsWith(".entitlements"));
  for (const p of entPaths.slice(0, 5)) {
    sources.push(p.slice(root.length + 1));
    const { domains } = parseEntitlements(p);
    domainHosts.push(...domains.map((d) => hostFromApplinks(d)).filter((h): h is string => Boolean(h)));
  }

  const manifest =
    findFiles(root, (rel, name) => name === "AndroidManifest.xml" && rel.includes("src/main")).sort(
      (a, b) => a.split("/").length - b.split("/").length,
    )[0] ?? join(root, "android/app/src/main/AndroidManifest.xml");

  if (existsSync(manifest)) {
    sources.push(manifest.slice(root.length + 1));
    const { packageName, hosts } = parseAndroidManifest(manifest);
    if (!androidPackage && packageName) androidPackage = packageName;
    domainHosts.push(...hosts);
  }

  const pbxText = readFirstPbxproj(root);
  if (!iosBundle) iosBundle = bundleIdFromPlist(root) ?? bundleIdFromPbxproj(pbxText);
  const teamId = iosTeamIdFromPbxproj(pbxText);
  if (pbxText && (teamId || bundleIdFromPbxproj(pbxText))) sources.push("ios/*.pbxproj");

  const fingerprints = shaFromEas(root);
  if (fingerprints.length) sources.push("eas.json");

  const stack = detectStack(root, expoSources);
  const domain = pickPrimaryDomain(domainHosts);
  if (!domain) {
    return {
      ok: false,
      reason:
        "Could not find an associated link host in this project.\n" +
        "Looked for applinks: in Expo config, iOS entitlements, and Android intent filters.\n" +
        "Pass <domain> explicitly or add associatedDomains / intent filter host, then retry.",
    };
  }

  if (domainHosts.length > 1) {
    const uniq = [...new Set(domainHosts.map((h) => h.toLowerCase()))];
    if (uniq.length > 1) {
      notes.push(`Multiple link hosts found (${uniq.join(", ")}); diagnosing ${domain}. Override with an explicit <domain>.`);
    }
  }

  let iosAppId: string | undefined;
  if (teamId && iosBundle) iosAppId = `${teamId}.${iosBundle}`;
  else if (iosBundle) notes.push(`Found iOS bundle id ${iosBundle} but no DEVELOPMENT_TEAM in ios/*.pbxproj — pass --ios TEAMID.${iosBundle}.`);

  const input: DiagnoseInputRaw = {
    domain,
    iosAppId,
    androidPackage,
    androidFingerprints: fingerprints.slice(0, 5),
    paths: [],
  };

  if (!androidPackage) notes.push("No Android applicationId found — Android package checks will be informational only.");

  return { ok: true, root, stack, sources: [...new Set(sources)], input, notes };
}