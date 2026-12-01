import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Architecture boundaries (see docs/ARCHITECTURE.md).
 *
 *   app  ──►  modules  ──►  shared
 *
 * - Anyone may import a module, but only through its public API (`@/modules/<name>`).
 * - `shared` is the bottom layer: it must never import from `modules` or `app`.
 * - `assets` is a pure library of 3D objects: it must not know about the room,
 *   the portfolio or the lab that use it.
 */
const deepModuleImport = {
  group: ["@/modules/*/*"],
  message:
    "Import modules through their public API only, e.g. `@/modules/room` (add exports to the module's index.ts).",
};

const appImport = {
  group: ["@/app", "@/app/*"],
  message: "Nothing may import from the routing layer (src/app).",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [deepModuleImport, appImport] }],
    },
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            appImport,
            {
              group: ["@/modules", "@/modules/*"],
              message: "`shared` is the bottom layer and must not depend on feature modules.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/modules/assets/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            appImport,
            deepModuleImport,
            {
              group: ["@/modules/room", "@/modules/portfolio", "@/modules/lab"],
              message: "Assets are reusable 3D objects and must not depend on the scenes that use them.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
