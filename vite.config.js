import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" lets the built site work from a sub-path (for example GitHub Pages).
// When the Express backend exists, /api calls are proxied to it in dev.
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:5000" } },
});
