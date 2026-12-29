import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve("dist");
const prefix = "/PulseGrid/pdf-editor-experiment/";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".bcmap": "application/octet-stream",
  ".properties": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".gif": "image/gif",
};
http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  if (!url.pathname.startsWith(prefix)) {
    res.writeHead(404).end("Not found");
    return;
  }
  const relative = decodeURIComponent(url.pathname.slice(prefix.length)) || "index.html";
  const file = path.resolve(root, relative);
  if (!file.startsWith(root + path.sep) && file !== path.join(root, "index.html")) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end("Not found");
    return;
  }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "X-Content-Type-Options": "nosniff" });
  fs.createReadStream(file).pipe(res);
}).listen(4173, "127.0.0.1");
