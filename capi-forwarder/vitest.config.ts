import {defineConfig} from "vitest/config";

// Standalone Vitest config so tests run in a plain Node environment without
// loading the React Router / Vite app plugins.
export default defineConfig({
  test: {
    environment: "node",
    include: ["app/**/*.test.ts"],
  },
});
