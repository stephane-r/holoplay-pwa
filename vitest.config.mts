import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Unit tests only — e2e/*.spec.ts are Playwright tests, run separately.
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "node",
    unstubGlobals: true,
    // In-memory IndexedDB for the Dexie database tests — loaded before any
    // test module, since Dexie captures the IndexedDB API on import.
    setupFiles: ["fake-indexeddb/auto"],
  },
});
