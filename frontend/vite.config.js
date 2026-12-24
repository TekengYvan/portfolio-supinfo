import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "redirect-old-biography",
      configureServer(server) {
        server.middlewares.use("/biographie", (_req, res) => {
          res.writeHead(308, { Location: "/#about" });
          res.end();
        });
      },
    },
  ],
  server: {
    proxy: { "/api": { target: "http://127.0.0.1:5000", changeOrigin: true } },
  },
});
