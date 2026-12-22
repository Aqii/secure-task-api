const crypto = require("crypto");
const SECRET = () => process.env.JWT_SECRET || "dev-only-secret-change-me";
const b64 = (buf) => Buffer.from(buf).toString("base64url");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, "hex"));
}
function signToken(payload, ttlSeconds = 3600) {
  const header = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  const sig = crypto.createHmac("sha256", SECRET()).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}
function verifyToken(token) {
  const [header, body, sig] = String(token || "").split(".");
  if (!header || !body || !sig) return null;
  const expected = crypto.createHmac("sha256", SECRET()).update(`${header}.${body}`).digest("base64url");
  if (sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString());
  return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
}
module.exports = { hashPassword, verifyPassword, signToken, verifyToken };
