import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    // Loads the sample course catalog before each test file (see src/test/setup.ts).
    setupFiles: ["./src/test/setup.ts"],
  },
});
