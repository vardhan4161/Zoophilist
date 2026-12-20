import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import apiApp from "./artifacts/api-server/src/app";
import { initDbSchema } from "./lib/db/src";

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);
  if (process.env.NODE_ENV === "production" && !process.env.DATABASE_URL) {
    throw new Error("Production requires DATABASE_URL for booking storage");
  }

  // Initialize DB schema if PostgreSQL is connected
  try {
    await initDbSchema();
  } catch (err: any) {
    console.warn("[Server] DB schema init non-fatal warning:", err?.message);
  }

  // Mount API server
  app.use(apiApp);

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve("artifacts/zoophilist/dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      configFile: path.resolve("artifacts/zoophilist/vite.config.ts"),
      server: {
        middlewareMode: true,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Zoophilist server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
