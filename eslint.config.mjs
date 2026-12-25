import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Physical left/right utilities break right-to-left layouts. Use ms-, me-, ps-, pe-, start-, end-.
const physical = String.raw`(^|[\s:!-])(m[lr]|p[lr]|left|right|border-[lr]|rounded-[lr]|rounded-[tb][lr]|text-left|text-right)(-|\s|$)`;
const message = "Use logical classes (ms-, pe-, start-, text-start) so right-to-left layouts work.";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**/*.tsx", "components/**/*.tsx", "features/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: `JSXAttribute[name.name='className'] Literal[value=/${physical}/]`, message },
        { selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=/${physical}/]`, message },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "prototype/**",
    "lib/database.types.ts",
    "playwright-report/**",
    "test-results/**",
  ]),
]);
