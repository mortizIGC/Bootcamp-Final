import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" makes the built files work inside a GitHub Pages sub-folder
export default defineConfig({
  plugins: [react()],
  base: "./",
});
