// Claude Code Stop hook: when Claude finishes a turn, run `npm run check:quick`. If it fails, block the
// stop and send the failure back to Claude to fix (exit code 2, message on stderr).
// It blocks only once: when Claude stops again after that, Claude Code sets `stop_hook_active`, and the
// hook lets it stop, so it can never loop. The next turn is checked again from the start.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
if (input.stop_hook_active) process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

// The checks need the Node version in .nvmrc, and a plain shell may start with an older default.
const nvmScript = path.join(process.env.NVM_DIR ?? path.join(homedir(), ".nvm"), "nvm.sh");
const command = existsSync(nvmScript)
  ? `. "${nvmScript}" && nvm use --silent >/dev/null && npm run check:quick`
  : "npm run check:quick";

const result = spawnSync(command, {
  cwd: projectDir,
  shell: existsSync(nvmScript) ? "/bin/bash" : true,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (result.status === 0) process.exit(0);

// Send the end of the output, where the failing check reports, without colour codes.
const output = `${result.stdout ?? ""}${result.stderr ?? ""}${result.error ? `\n${result.error.message}` : ""}`;
const tail = stripVTControlCharacters(output).trimEnd().split("\n").slice(-80).join("\n");
process.stderr.write(`npm run check:quick failed. Fix what it found, then finish. The end of its output:\n\n${tail}\n`);
process.exit(2);
