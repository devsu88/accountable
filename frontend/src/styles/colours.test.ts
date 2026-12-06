import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Every colour lives in tokens.css, so both modes can set it. Anything else must use var(--…).
const SRC = path.join(import.meta.dirname, "..");
const COLOUR =
  /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|(?<![\w-])(?:white|black)(?![\w-])/i;

const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((file) => file.split(path.sep).join("/"))
  .filter((file) => /\.(css|tsx?)$/.test(file) && !/\.test\.tsx?$/.test(file) && file !== "styles/tokens.css");

test.each(["#fff", "rgba(0, 0, 0, 0.6)", "oklch(70% 0.1 200)", "background: white"])(
  "the check catches %s",
  (sample) => {
    expect(COLOUR.test(sample)).toBe(true);
  },
);

test.each(["var(--ink)", "white-space: nowrap"])("the check lets %s through", (sample) => {
  expect(COLOUR.test(sample)).toBe(false);
});

test("the scan sees the app's styles and components", () => {
  expect(files).toEqual(expect.arrayContaining(["styles/global.css", "components/ui/Button.module.css", "App.tsx"]));
});

test("no colour literal appears outside tokens.css", () => {
  const offenders = files.flatMap((file) =>
    readFileSync(path.join(SRC, file), "utf8")
      .split("\n")
      .flatMap((line, i) => (COLOUR.test(line) ? [`${file}:${i + 1}: ${line.trim()}`] : [])),
  );
  expect(offenders).toEqual([]);
});
