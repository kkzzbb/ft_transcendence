import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development, Vite forwards /api and /game to the servers running on this machine, the same
// paths nginx forwards in Docker. The browser code always talks to its own origin.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:3000",
      "/game": { target: "ws://localhost:4000", ws: true },
    },
  },
});
