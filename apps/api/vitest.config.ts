import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

// Vitest's default transformer (esbuild) does not emit decorator metadata, which NestJS needs
// for dependency injection. SWC does, using the settings in tsconfig.json.
export default defineConfig({
  plugins: [swc.vite({ module: { type: "es6" } })],
});
