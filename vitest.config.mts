import { defineConfig } from "vitest/config";

export default defineConfig({
  // The same "@/" shortcut as in tsconfig.json.
  resolve: { alias: { "@": import.meta.dirname } },
});
