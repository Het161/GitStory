import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    // macOS AppleDouble sidecars, created when the repo lives on a non-HFS
    // volume (exFAT/FAT32). They are binary metadata, not source, and fail
    // the parser during `next build`.
    ignores: ["**/._*"],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default eslintConfig;
