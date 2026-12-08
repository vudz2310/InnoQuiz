import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  build: {
    sourcemap: false,
  },
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/v1": {
        target: "http://127.0.0.1:3200",
        changeOrigin: true,
      },
      "/storage": {
        target: "http://localhost:3200",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:3200",
        changeOrigin: true,
      },
    },
  },
});
