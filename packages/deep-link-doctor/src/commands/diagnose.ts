import { ZodError } from "zod";
import { diagnose } from "../../engine/index.js";

const icon = { pass: "✔", fail: "✖", warn: "!", info: "i" } as const;

const USAGE =
  "Usage: deeplink-doctor-cli diagnose <domain> [--ios TEAMID.bundle] [--package com.app] [--sha256 FP]... [--path URL-or-path]... [--json] [--exit-nonzero-on-fail] [--allow-private]";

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

export async function runDiagnose(argv: string[]): Promise<number> {
  const get = (k: string) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const all = (k: string) => argv.flatMap((a, i) => (a === `--${k}` ? [argv[i + 1]] : []));

  const domain = argv.find((a) => !a.startsWith("--") && argv[argv.indexOf(a) - 1]?.startsWith("--") !== true);
  if (!domain) {
    console.error(USAGE);
    return 2;
  }

  const exitOnFail = argv.includes("--exit-nonzero-on-fail");
  try {
    const report = await diagnose(
      {
        domain,
        iosAppId: get("ios"),
        androidPackage: get("package"),
        androidFingerprints: all("sha256"),
        paths: all("path"),
      },
      { allowPrivate: argv.includes("--allow-private") },
    );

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