// Only the test harness can report progress during the simulated outage.
import http from "node:http";
import fs from "node:fs";
const probe = fs.readFileSync("tests/device/driver.js");
let offline = false;
const streams = new Set();
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/__test/") && req.method === "POST") {
    const stage = decodeURIComponent(req.url.slice("/__test/".length));
    if (stage === "signed-in") {
      console.log("OS control signed-in received");
      res.once("finish", () => console.log("OS control signed-in response finished", res.statusCode));
      res.once("close", () => {
        if (!res.writableFinished) console.log("OS control signed-in response closed early");
      });
    }
    if (stage === "disconnect") {
      offline = true;
      for (const stream of streams) stream.destroy();
    }
    if (stage === "reopened") offline = false;
    fs.appendFileSync(process.env.PROGRESS, stage + "\n");
    console.log("OS probe", stage);
    res.end("ok");
    return;
  }
  if (!offline && req.url === "/__smoke") {
    res.setHeader("content-type", "text/html");
    res.end(`<script>fetch("/__test/smoke",{method:"POST"})</script>`);
    return;
  }
  if (offline) {
    res.destroy();
    return;
  }
  const upstream = http.request(
    {
      hostname: "127.0.0.1",
      port: 18080,
      path: req.url,
      method: req.method,
      headers: req.headers,
    },
    (reply) => {
      if (
        ["/api/v1/session", "/api/v1/snapshot", "/api/v1/actions", "/api/v1/events"].includes(
          req.url,
        )
      )
        console.log("OS HTTP", req.url, reply.statusCode);
      const headers = { ...reply.headers };
      const script = /^\/assets\/index-[^/]+\.js$/.test(req.url);
      if (script) delete headers["content-length"];
      res.writeHead(reply.statusCode, headers);
      if (req.url === "/api/v1/events") {
        streams.add(res);
        res.on("close", () => streams.delete(res));
      }
      reply.pipe(res, { end: false });
      reply.on("end", () => res.end(script ? probe : undefined));
    },
  );
  res.on("close", () => upstream.destroy());
  upstream.on("error", () => res.destroy());
  req.pipe(upstream);
});
server.listen(18081, "127.0.0.1", () => console.log("OS probe ready"));
