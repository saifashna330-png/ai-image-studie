import http from "node:http";
import { URL } from "node:url";

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);

  if (parsedUrl.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "ai-image-studio-server" }));
    return;
  }

  if (parsedUrl.pathname === "/api/generate" && req.method === "GET") {
    const prompt = parsedUrl.searchParams.get("prompt") || "";
    const width = parsedUrl.searchParams.get("width") || "1024";
    const height = parsedUrl.searchParams.get("height") || "1024";
    const model = parsedUrl.searchParams.get("model") || "flux";
    const seed = parsedUrl.searchParams.get("seed") || Math.floor(Math.random() * 1000000);

    if (!prompt.trim()) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Prompt is required" }));
      return;
    }

    const upstreamUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${encodeURIComponent(width)}&height=${encodeURIComponent(height)}&model=${encodeURIComponent(model)}&seed=${encodeURIComponent(seed)}&nologo=true`;

    try {
      const upstreamRes = await fetch(upstreamUrl);
      if (!upstreamRes.ok) {
        res.writeHead(upstreamRes.status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Upstream image error" }));
        return;
      }

      const contentType = upstreamRes.headers.get("content-type") || "image/jpeg";
      const arrayBuffer = await upstreamRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      res.writeHead(200, {
        "Content-Type": contentType,
        "Content-Length": buffer.length,
        "Cache-Control": "public, max-age=3600"
      });
      res.end(buffer);
    } catch (err) {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Failed to reach Pollinations AI", details: err.message }));
    }
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
