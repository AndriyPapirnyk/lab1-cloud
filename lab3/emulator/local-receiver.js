import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? 8080);
const API_KEY = process.env.API_KEY ?? "local-key";
const counts = {};

createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/measurements") {
    res.writeHead(404).end();
    return;
  }
  if (req.headers["x-api-key"] !== API_KEY) {
    res.writeHead(401, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "invalid key" }));
    return;
  }
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    const m = JSON.parse(body);
    counts[m.sensor_id] = (counts[m.sensor_id] ?? 0) + 1;
    res.writeHead(202, { "Content-Type": "application/json" }).end(JSON.stringify({ message_id: `local-${Date.now()}` }));
  });
}).listen(PORT, () => console.log(`local receiver on http://localhost:${PORT}/measurements`));

setInterval(() => console.log("received:", JSON.stringify(counts)), 5000);
