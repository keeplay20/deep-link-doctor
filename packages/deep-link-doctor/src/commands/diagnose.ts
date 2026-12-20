import { ZodError } from "zod";
import { diagnose } from "../../engine/index.js";
import { detectDiagnoseInputFromProject } from "../lib/from-project.js";
import type { DiagnoseInputRaw } from "../../engine/types.js";

const icon = { pass: "✔", fail: "✖", warn: "!", info: "i" } as const;

const USAGE =
  "Usage: deeplink-doctor-cli diagnose [--from-project] [<domain>] [--cwd <dir>] [--ios TEAMID.bundle] [--package com.app] [--sha256 FP]... [--path URL-or-path]... [--json] [--exit-nonzero-on-fail] [--allow-private]";

function printDiagnoseError(e: unknown, json: boolean): void {
  if (e instanceof ZodError) {
    const issues = e.issues.map((i) => ({ path: i.path.map(String), message: i.message }));
    if (json) console.log(JSON.stringify({ error: "Invalid input", issues }, null, 2));
    else {
      for (const issue of issues) {
        const where = issue.path.length ? ` (${issue.path.join(".")})` : "";
        console.error(`Invalid input${where}: ${issue.message}`);
      }
    }
    return;
  }
  const msg = e instanceof Error ? e.message : String(e);
  if (json) console.log(JSON.stringify({ error: msg }));
  else console.error(msg);
}

function positionalDomain(argv: string[]): string | undefined {
  const skipValueAfter = new Set(["cwd", "ios", "package", "sha256", "path"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("--")) return a;
    if (a.startsWith("--") && skipValueAfter.has(a.slice(2)) && argv[i + 1]) i++;
  }
  return undefined;
}

function mergeDiagnoseInput(detected: DiagnoseInputRaw, argv: string[]): DiagnoseInputRaw {
  const get = (k: string) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const all = (k: string) => argv.flatMap((a, i) => (a === `--${k}` ? [argv[i + 1]] : []));
  const domainOverride = positionalDomain(argv);

  const paths = all("path");
  const sha256 = all("sha256");

  return {
    domain: domainOverride ?? detected.domain,
    iosAppId: get("ios") ?? detected.iosAppId,
    androidPackage: get("package") ?? detected.androidPackage,
    androidFingerprints: sha256.length ? sha256 : (detected.androidFingerprints ?? []),
    paths: paths.length ? paths : (detected.paths ?? []),
  };
}

export async function runDiagnose(argv: string[]): Promise<number> {
  const get = (k: string) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const all = (k: string) => argv.flatMap((a, i) => (a === `--${k}` ? [argv[i + 1]] : []));

  const fromProject = argv.includes("--from-project");
  const domain = positionalDomain(argv);

  if (!fromProject && !domain) {
    console.error(USAGE);
    return 2;
  }

  const exitOnFail = argv.includes("--exit-nonzero-on-fail");
  try {
    let input: DiagnoseInputRaw;
    if (fromProject) {
      const cwd = get("cwd") ?? process.cwd();
      const detected = await detectDiagnoseInputFromProject(cwd);
      if (!detected.ok) {
        console.error(detected.reason);
        return 2;
      }
      for (const note of detected.notes) console.error(`Note: ${note}`);
      console.error(
        `Detected from project (${detected.stack}, ${detected.root}): domain=${detected.input.domain}` +
          (detected.input.iosAppId ? `, ios=${detected.input.iosAppId}` : "") +
          (detected.input.androidPackage ? `, package=${detected.input.androidPackage}` : ""),
      );
      input = mergeDiagnoseInput(detected.input, argv);
    } else {
      input = {
        domain: domain!,
        iosAppId: get("ios"),
        androidPackage: get("package"),
        androidFingerprints: all("sha256"),
        paths: all("path"),
      };
    }

    const report = await diagnose(input, { allowPrivate: argv.includes("--allow-private") });

    if (argv.includes("--json")) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      for (const c of report.results) {
        console.log(`${icon[c.status]} [${c.module}] ${c.title}: ${c.message}`);
        if (c.evidence) console.log("    " + c.evidence.split("\n").join("\n    "));
        if (c.fix && c.status !== "pass") console.log("    Fix: " + c.fix);
      }
      console.log(`\n${report.summary.pass} passed, ${report.summary.fail} failed, ${report.summary.warn} warnings`);
    }

    return exitOnFail && report.summary.fail > 0 ? 1 : 0;
  } catch (e) {
    printDiagnoseError(e, argv.includes("--json"));
    return 2;
  }
}