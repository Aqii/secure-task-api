const { test, before, after } = require("node:test");
const assert = require("node:assert");
process.env.JWT_SECRET = "test-secret";
const { createApp } = require("../src/app");
let server, base;
before(async () => { server = createApp(); await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());
const call = async (method, path, body, token) => {
  const res = await fetch(base + path, { method,
    headers: { "Content-Type": "application/json",
               ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, json: await res.json() };
};

test("register, create and list own tasks", async () => {
  const reg = await call("POST", "/auth/register", { email: "a@test.dev", password: "password123" });
  assert.equal(reg.status, 201);
  const created = await call("POST", "/tasks", { title: "Ship it" }, reg.json.token);
  assert.equal(created.status, 201);
  const list = await call("GET", "/tasks", null, reg.json.token);
  assert.equal(list.json.tasks.length, 1);
});
test("tasks are scoped to the owner", async () => {
  const a = await call("POST", "/auth/register", { email: "b@test.dev", password: "password123" });
  const t = await call("POST", "/tasks", { title: "Private" }, a.json.token);
  const other = await call("POST", "/auth/register", { email: "c@test.dev", password: "password123" });
  const stolen = await call("PATCH", `/tasks/${t.json.task.id}`, { done: true }, other.json.token);
  assert.equal(stolen.status, 404);
});
test("bad login and missing token are rejected", async () => {
  assert.equal((await call("POST", "/auth/login",
    { email: "a@test.dev", password: "wrong-password" })).status, 401);
  assert.equal((await call("GET", "/tasks")).status, 401);
  assert.equal((await call("GET", "/tasks", null, "not.a.token")).status, 401);
});
