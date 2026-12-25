const express = require("express");
const { httpRequests, httpLatency } = require("../metrics");

const router = express.Router();
const tasks = new Map();
let nextId = 1;

router.get("/tasks", (_req, res) => {
  res.json([...tasks.values()]);
});

router.post("/tasks", (req, res) => {
  const { title } = req.body ?? {};
  if (!title || typeof title !== "string") {
    return res.status(400).json({ error: "title (string) is required" });
  }
  const task = { id: nextId++, title, done: false, createdAt: new Date().toISOString() };
  tasks.set(task.id, task);
  httpRequests.inc({ route: "/tasks", code: 201 });
  httpLatency.observe({ route: "/tasks" }, 0.01);
  res.status(201).json(task);
});


router.put("/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.get(id);

  if (!task) {
    return res.status(404).json({ error: "task not found" });
  }

  const { title } = req.body ?? {};

  if (!title || typeof title !== "string") {
    return res.status(400).json({ error: "title (string) is required" });
  }

  task.title = title;

  res.status(200).json(task);
});


router.post("/tasks/:id/complete", (req, res) => {
  const task = tasks.get(Number(req.params.id));
  if (!task) return res.status(404).json({ error: "task not found" });
  task.done = true;
  res.json(task);
});

router.delete("/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!tasks.has(id)) return res.status(404).json({ error: "task not found" });
  tasks.delete(id);
  res.status(204).end();
});

module.exports = router;
