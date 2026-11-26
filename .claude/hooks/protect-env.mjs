// Claude Code PreToolUse hook: blocks any edit to a .env file (.env, .env.local and so on), whether
// through the file tools or a shell command. `.env.example` holds no secrets and stays editable.
// Exit code 2 blocks the tool call and tells Claude why on stderr.
import { readFileSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const tool = input.tool_name ?? "";
const args = input.tool_input ?? {};

// A file named .env or .env.<anything>, apart from .env.example.
const isEnvFile = (file) => /^\.env(\.(?!example$)[^/\\]+)?$/.test(path.basename(file));

// A shell command that names a .env file and writes, moves, copies over or deletes something.
// It can't read every possible command, but it catches the usual ways of changing a file.
const ENV_IN_COMMAND = /(^|[\s'"=:/\\<>])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s'";|&)<>])/;
const WRITES =
  />|\btee\b|\bsed\b[^|;&]*\s-[a-zA-Z]*i|\bperl\b[^|;&]*\s-[a-zA-Z]*i|\b(cp|mv|rm|truncate|dd|install|ln|touch|chmod)\b/;

function blockedReason() {
  const file = args.file_path ?? args.notebook_path;
  if (typeof file === "string" && isEnvFile(file)) return `${tool} on ${path.basename(file)}`;
  if (tool === "Bash" && typeof args.command === "string") {
    if (ENV_IN_COMMAND.test(args.command) && WRITES.test(args.command))
      return "a shell command that changes a .env file";
  }
  return null;
}

const reason = blockedReason();
if (reason) {
  process.stderr.write(
    `Blocked: ${reason}. .env files hold local secrets and must not be edited by Claude. ` +
      "Ask the user to make the change themselves.\n",
  );
  process.exit(2);
}
