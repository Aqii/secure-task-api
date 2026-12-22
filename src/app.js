const http = require("http");
const crypto = require("crypto");
const { hashPassword, verifyPassword, signToken, verifyToken } = require("./auth");

function createApp() {
  const users = new Map(); // email -> {id, email, passwordHash}
  const tasks = new Map(); // id -> {id, ownerId, title, done}
  const send = (res, status, obj) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  };
  const readBody = (req) => new Promise((resolve) => {
    let data = ""; req.on("data", (c) => (data += c));
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve(null); } });
  });

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const body = ["POST", "PATCH"].includes(req.method) ? await readBody(req) : {};
    if (body === null) return send(res, 400, { error: "Invalid JSON" });

    if (req.method === "POST" && url.pathname === "/auth/register") {
      const { email, password } = body;
      if (!email || !password || password.length < 8)
        return send(res, 400, { error: "Email and a password of 8+ characters required" });
      if (users.has(email)) return send(res, 409, { error: "Email already registered" });
      const user = { id: crypto.randomUUID(), email, passwordHash: hashPassword(password) };
      users.set(email, user);
      return send(res, 201, { token: signToken({ sub: user.id, email }) });
    }
    if (req.method === "POST" && url.pathname === "/auth/login") {
      const user = users.get(body.email || "");
      if (!user || !verifyPassword(body.password || "", user.passwordHash))
        return send(res, 401, { error: "Invalid credentials" });
      return send(res, 200, { token: signToken({ sub: user.id, email: user.email }) });
    }

    const auth = verifyToken((req.headers.authorization || "").replace("Bearer ", ""));
    if (!auth) return send(res, 401, { error: "Missing, invalid or expired token" });
    const mine = (id) => { const t = tasks.get(id); return t && t.ownerId === auth.sub ? t : null; };

    if (req.method === "GET" && url.pathname === "/tasks")
      return send(res, 200, { tasks: [...tasks.values()].filter((t) => t.ownerId === auth.sub) });
    if (req.method === "POST" && url.pathname === "/tasks") {
      if (!body.title || !String(body.title).trim())
        return send(res, 400, { error: "Title required" });
      const task = { id: crypto.randomUUID(), ownerId: auth.sub,
                     title: String(body.title).trim(), done: false };
      tasks.set(task.id, task);
      return send(res, 201, { task });
    }
    const match = url.pathname.match(/^\/tasks\/(.+)$/);
    if (match && req.method === "PATCH") {
      const task = mine(match[1]);
      if (!task) return send(res, 404, { error: "Task not found" });
      if (body.title !== undefined) task.title = String(body.title);
      if (body.done !== undefined) task.done = Boolean(body.done);
      return send(res, 200, { task });
    }
    if (match && req.method === "DELETE") {
      if (!mine(match[1])) return send(res, 404, { error: "Task not found" });
      tasks.delete(match[1]);
      return send(res, 200, { deleted: true });
    }
    return send(res, 404, { error: "Not found" });
  });
}
module.exports = { createApp };
