const request = require("supertest");
const app = require("../src/app");

describe("health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/healthz");
    expect(res.status).toBe(200);
    expect(res.text).toContain("ok");
  });
});

describe("tasks CRUD", () => {
  it("creates a task", async () => {
    const res = await request(app).post("/tasks").send({ title: "write helm chart" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: "write helm chart", done: false });
    expect(res.body.id).toBeGreaterThan(0);
  });

  it("rejects a task without a title", async () => {
    const res = await request(app).post("/tasks").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/);
  });

  it("completes an existing task", async () => {
    const created = await request(app).post("/tasks").send({ title: "learn kubectl" });
    const res = await request(app).post(`/tasks/${created.body.id}/complete`);
    expect(res.status).toBe(200);
    expect(res.body.done).toBe(true);
  });

  it("404s completing an unknown task", async () => {
    const res = await request(app).post("/tasks/9999/complete");
    expect(res.status).toBe(404);
  });

  it("deletes an existing task", async () => {
    const created = await request(app).post("/tasks").send({ title: "delete me" });
    const del = await request(app).delete(`/tasks/${created.body.id}`);
    expect(del.status).toBe(204);
    const list = await request(app).get("/tasks");
    expect(list.body.find((t) => t.id === created.body.id)).toBeUndefined();
  });

it("404s when deleting an unknown task", async () => {
  const res = await request(app).delete("/tasks/9999");

  expect(res.status).toBe(404);
  expect(res.body.error).toBe("task not found");
});
  it("updates an existing task title", async () => {
    const created = await request(app)
      .post("/tasks")
      .send({ title: "Learn Docker" });
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ title: "Learn Kubernetes" });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: created.body.id,
      title: "Learn Kubernetes",
      done: false
    });
  });

  it("404s when updating an unknown task", async () => {
    const res = await request(app)
      .put("/tasks/9999")
      .send({ title: "Updated title" });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("task not found");
  });

  it("rejects an update without a valid title", async () => {
    const created = await request(app)
      .post("/tasks")
      .send({ title: "Original title" });

    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ title: "" });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/);
  });


  it("exposes prometheus metrics", async () => {
    const res = await request(app).get("/metrics");
    expect(res.status).toBe(200);
    expect(res.text).toContain("http_requests_total");
  });
});
