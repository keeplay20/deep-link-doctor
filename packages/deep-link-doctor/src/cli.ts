#!/usr/bin/env node
import { runDiagnose } from "./commands/diagnose.js";
import { runInstall, runUpdate } from "./commands/install.js";
import { runVersion } from "./commands/version.js";

const [, , sub, ...rest] = process.argv;

const USAGE = `Usage:
  deeplink-doctor-cli install [--cwd <dir>] [--yes] [--force]
  deeplink-doctor-cli update [--cwd <dir>] [--yes] [--force]
  deeplink-doctor-cli version [--cwd <dir>]
  deeplink-doctor-cli diagnose <domain> [options]
`;

async function main(): Promise<void> {
  let code = 0;
  switch (sub) {
    case "install":
      code = await runInstall(rest);
      break;
    case "update":
      code = await runUpdate(rest);
      break;
    case "version":
      code = runVersion(rest);
      break;
    case "diagnose":
      code = await runDiagnose(rest);
      break;
    case "help":
    case "-h":
    case "--help":
      console.log(USAGE);
      break;
    case undefined:
      console.error(USAGE);
      code = 2;
      break;
    default:
      console.error(`Unknown command: ${sub}\n${USAGE}`);
      code = 2;
  }
  process.exit(code);
}

main();