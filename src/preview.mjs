// Serves ./dist at http://localhost:8080 for a quick local look.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const root = new URL("../dist/", import.meta.url);
const types = { ".html": "text/html; charset=utf-8", ".txt": "text/plain" };
const port = Number(process.env.PORT || 8080);

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "");
  if (path.includes("..")) { res.writeHead(400).end(); return; }
  if (path === "" || path.endsWith("/")) path += "index.html";
  try {
    const body = await readFile(new URL(path, root));
    res.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404, { "Content-Type": types[".html"] }).end(await readFile(new URL("404.html", root)));
  }
}).listen(port, () => console.log(`Preview at http://localhost:${port}`));
