import { ZodError } from "zod";
import { diagnose } from "../engine";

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

const args = process.argv.slice(2);
const get = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const all = (k: string) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));

const domain = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1]?.startsWith("--") !== true);
if (!domain) {
  console.error(
    "Usage: deeplink-doctor <domain> [--ios TEAMID.bundle] [--package com.app] [--sha256 FP]... [--path URL-or-/path]... [--json] [--exit-nonzero-on-fail] [--allow-private]",
  );
  process.exit(2);
}
const icon = { pass: "✔", fail: "✖", warn: "!", info: "i" } as const;
const exitOnFail = args.includes("--exit-nonzero-on-fail");
diagnose({ domain, iosAppId: get("ios"), androidPackage: get("package"), androidFingerprints: all("sha256"), paths: all("path") },
  { allowPrivate: args.includes("--allow-private") })
  .then((r) => {
    if (args.includes("--json")) console.log(JSON.stringify(r, null, 2));
    else {
      for (const c of r.results) {
        console.log(`${icon[c.status]} [${c.module}] ${c.title}: ${c.message}`);
        if (c.evidence) console.log("    " + c.evidence.split("\n").join("\n    "));
        if (c.fix && c.status !== "pass") console.log("    Fix: " + c.fix);
      }
      console.log(`\n${r.summary.pass} passed, ${r.summary.fail} failed, ${r.summary.warn} warnings`);
    }
    // Broken deep-link checks are successful diagnosis output, not tool failure.
    const code = exitOnFail && r.summary.fail > 0 ? 1 : 0;
    process.exit(code);
  })
  .catch((e) => {
    printDiagnoseError(e, args.includes("--json"));
    process.exit(2);
  });
