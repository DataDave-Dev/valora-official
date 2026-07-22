// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Plugin/agent template files, not app code.
    ".agents/**",
  ]),
  ...storybook.configs["flat/recommended"],
  {
    // Semantic HTML enforcement (openspec: adopt-semantic-html).
    // Plugin "jsx-a11y" is registered by eslint-config-next/core-web-vitals.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "jsx-a11y/no-static-element-interactions": "error",
      "jsx-a11y/click-events-have-key-events": "error",
      "jsx-a11y/no-noninteractive-element-interactions": "error",
      "jsx-a11y/label-has-associated-control": [
        "error",
        { controlComponents: ["TextInput", "Select", "Input"], depth: 3 },
      ],
      "jsx-a11y/heading-has-content": "error",
      "jsx-a11y/anchor-is-valid": "error",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
]);

export default eslintConfig;
