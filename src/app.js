const express = require("express");

function createApp(deps = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/files/:key/presigned-url", async (req, res, next) => {
    try {
      if (!deps.getPresignedUrl) {
        return res.status(503).json({ error: "file service not configured" });
      }
      const url = await deps.getPresignedUrl(req.params.key);
      return res.json({ url, expiresInSeconds: 300 });
    } catch (err) {
      return next(err);
    }
  });

  app.use((err, req, res, next) => {
    console.error(JSON.stringify({ level: "error", message: err.message }));
    res.status(500).json({ error: "internal server error" });
  });

  return app;
}

module.exports = { createApp };
