const express = require("express");
const tasks = require("./routes/tasks");
const metrics = require("./metrics");

const app = express();
app.use(express.json());

app.get("/healthz", (_req, res) => res.status(200).send("ok"));
app.get("/metrics", async (_req, res) => res.type("text/plain").send(await metrics.registry.metrics()));

app.use("/", tasks);

app.use((_req, res) => res.status(404).json({ error: "not found" }));
app.use((err, _req, res, _next) => res.status(400).json({ error: err.message }));

module.exports = app;
