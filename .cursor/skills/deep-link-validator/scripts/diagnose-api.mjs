#!/usr/bin/env node
/** POST /api/diagnose from argv flags matching the CLI */
const args = process.argv.slice(2);
const getAll = (k) =>
  args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const get = (k) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const domain = args.find(
  (a) => !a.startsWith("--") && args[args.indexOf(a) - 1]?.startsWith("--") !== true,
);
if (!domain) {
  console.error("Missing domain");
  process.exit(2);
}

const body = { domain };
const ios = get("ios");
const pkg = get("package");
if (ios) body.iosAppId = ios;
if (pkg) body.androidPackage = pkg;
const fps = getAll("sha256");
if (fps.length) body.androidFingerprints = fps;
const paths = getAll("path");
if (paths.length) body.paths = paths;

const base = process.env.DEEPLINK_DOCTOR_API_URL?.replace(/\/$/, "");
if (!base) {
  console.error("DEEPLINK_DOCTOR_API_URL is not set");
  process.exit(2);
}

const res = await fetch(`${base}/api/diagnose`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const text = await res.text();
if (!res.ok) {
  console.error(text || `HTTP ${res.status}`);
  // Transport / API errors only — not “broken deep link” findings inside a 200 Report.
  process.exit(res.status >= 400 && res.status < 500 ? 2 : 1);
}
try {
  JSON.parse(text);
} catch {
  console.error("API returned non-JSON body");
  process.exit(1);
}
process.stdout.write(text);
if (!text.endsWith("\n")) process.stdout.write("\n");
process.exit(0);