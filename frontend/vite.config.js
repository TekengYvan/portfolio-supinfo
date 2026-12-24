import { defineConfig } from "vite";
import { existsSync, readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "preview-built-biography",
      configureServer(server) {
        server.middlewares.use("/biographie", (req, res, next) => {
          if (!existsSync("dist/biographie/index.html")) return next();
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(readFileSync("dist/biographie/index.html"));
        });
      },
    },
  ],
  server: {
    proxy: { "/api": { target: "http://127.0.0.1:5000", changeOrigin: true } },
  },
});
