import next from "next";
import { createServer } from "node:http";

process.env.DASHBOARD_LOCAL_LIVE = "1";
const port = 3000;
const app = next({ dev: true, hostname: "127.0.0.1", port });
const handler = app.getRequestHandler();
await app.prepare();
createServer((request, response) => {
  if (request.socket.remoteAddress !== "127.0.0.1" ||
      !["127.0.0.1:3000", "localhost:3000"].includes(request.headers.host ?? "") ||
      request.headers["x-forwarded-for"] || request.headers["x-forwarded-host"]) {
    response.writeHead(403).end();
    return;
  }
  if (request.headers.origin && !["http://127.0.0.1:3000", "http://localhost:3000"].includes(request.headers.origin)) {
    response.writeHead(403).end();
    return;
  }
  handler(request, response);
}).listen(port, "127.0.0.1", () => {
  console.log("Dashboard development tersedia di http://127.0.0.1:3000");
});
