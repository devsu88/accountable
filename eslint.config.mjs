// Lints the TypeScript: the frontend, the end-to-end tests and the scripts.
import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/",
      "**/dist/",
      "**/coverage/",
      "community_contributions/",
      "docs/",
      "course/",
      "test-results/",
      "playwright-report/",
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      complexity: ["error", 15],
    },
  },
  {
    files: ["frontend/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: [
      "frontend/vite.config.ts",
      "playwright.config.ts",
      "e2e/**/*.ts",
      "scripts/**/*.mjs",
      ".claude/hooks/*.mjs",
      "*.mjs",
    ],
    languageOptions: { globals: globals.node },
  },
);
