const client = require("prom-client");

client.collectDefaultMetrics();

const httpRequests = new client.Counter({
  name: "http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["route", "code"],
});
const httpLatency = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Request latency in seconds",
  labelNames: ["route"],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2],
});

const registry = client.register;
module.exports = { registry, httpRequests, httpLatency };
