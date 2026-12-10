// node kursovaya/check_api.js — disposable database on local MongoDB.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { createServer } = require("node:net");
const { setTimeout: delay } = require("node:timers/promises");
const mongoose = require("mongoose");

async function freePort() {
  const listener = createServer().listen(0);
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((err) => err ? reject(err) : resolve()));
  return port;
}

async function main() {
  const port = await freePort();
  const db = `oj_report_${randomUUID().replaceAll("-", "")}`;
  const uri = `mongodb://127.0.0.1:27017/${db}`;
  const conn = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 3000 }).asPromise();
  const child = spawn(process.execPath, ["server.js"], {
    cwd: require("node:path").join(__dirname, ".."),
    env: { ...process.env, PORT: String(port), MONGO_URI: uri, JWT_SECRET: randomUUID() },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const exited = once(child, "exit");
  let log = "";
  for (const stream of [child.stdout, child.stderr]) {
    stream.on("data", (chunk) => { log += chunk; });
  }
  const call = async (method, path, status, body, token) => {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      signal: AbortSignal.timeout(6000),
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const data = await res.json();
    assert.equal(res.status, status, `${method} ${path}: ${data.error || "unexpected status"}`);
    return data;
  };
  try {
    for (let i = 0; !log.includes("MongoDB connected") || !log.includes("Server running"); i++) {
      if (i === 200 || child.exitCode !== null) throw new Error("API failed to start:\n" + log);
      await delay(100);
    }

    const admin = { email: "report-admin@judge.local", password: "ReportAdmin123" };
    const user = { email: "report-user@judge.local", password: "ReportUser123" };
    const other = { email: "report-other@judge.local", password: "ReportOther123" };
    const signIn = async (input) => (await call("POST", "/auth/login", 200, input)).token;
    const register = (input, status = 201) => call("POST", "/auth/register", status, input);
    assert.equal((await register(admin)).role, "admin");
    assert.equal((await register(user)).role, "user");
    await register(other);
    await register(admin, 400);
    await call("POST", "/auth/login", 401, { ...user, password: "Incorrect123" });
    const [adminToken, userToken, otherToken] = await Promise.all([admin, user, other].map(signIn));
    const profile = await call("GET", "/auth/profile", 200, undefined, userToken);
    assert.equal(profile.role, "user");
    assert.equal(profile.email, user.email);
    assert.equal(Object.hasOwn(profile, "passwordHash"), false);
    console.log("OK auth, profile, roles");

    const problemBody = {
      title: "Сложение для проверки", description: "Даны числа a и b.", difficulty: "easy", points: 50,
      tests: [
        { input: "2 3", output: "5", isSample: true },
        { input: "-1 1", output: "0", isSample: false },
      ],
    };
    await call("POST", "/problems", 401, problemBody);
    await call("POST", "/problems", 403, problemBody, userToken);
    const p = await call("POST", "/problems", 201, problemBody, adminToken);
    const independent = await call("POST", "/problems", 201, { ...problemBody, title: "Другая задача" }, adminToken);
    const search = await call("GET", `/problems?search=${encodeURIComponent("Сложение")}`, 200);
    assert.deepEqual(search.map((item) => item.id), [p.id]);
    assert.equal((await call("PUT", `/problems/${p.id}`, 200, { points: 75 }, adminToken)).points, 75);
    const cases = `/problems/${p.id}/tests`;
    assert.deepEqual(search[0].tests.map((t) => t.input), ["2 3"]);
    for (const token of [undefined, userToken, adminToken]) {
      const doc = await call("GET", `/problems/${p.id}`, 200, undefined, token);
      assert.deepEqual(doc.tests.map((t) => t.input), ["2 3"]);
    }
    assert.deepEqual((await call("GET", `/problems/${p.id}/samples`, 200)).map((t) => t.input), ["2 3"]);
    await call("GET", cases, 401);
    await call("GET", cases, 403, undefined, userToken);
    assert.deepEqual((await call("GET", cases, 200, undefined, adminToken)).map((t) => t.input), ["2 3", "-1 1"]);
    console.log("OK problems, search, sample visibility and preservation");

    const tour = {
      title: "Контрольный тур", description: "Проверка состава",
      startsAt: "2026-12-10T07:00:00Z", endsAt: "2026-12-10T11:00:00Z",
      problemIds: [p.id],
    };
    await call("POST", "/contests", 400, { ...tour, endsAt: tour.startsAt }, adminToken);
    const missing = new mongoose.Types.ObjectId().toHexString();
    for (const problemIds of [[p.id, "invalid"], [p.id, missing], [p.id, null], "invalid"]) {
      await call("POST", "/contests", 400, { ...tour, problemIds }, adminToken);
    }
    assert.deepEqual(await call("GET", "/contests", 200), []);
    const c = await call("POST", "/contests", 201, tour, adminToken);
    await call("PUT", `/contests/${c.id}`, 400, { ...tour, problemIds: [missing] }, adminToken);
    assert.equal((await call("GET", `/contests/${c.id}`, 200)).problemIds[0].title, p.title);
    assert.equal((await call("PUT", `/contests/${c.id}`, 200, { ...tour, title: "Обновлённый тур" }, adminToken)).title, "Обновлённый тур");
    console.log("OK contests and dates");

    const payload = { problemId: p.id, contestId: c.id, language: "python", source: "print(sum(map(int, input().split())))" };
    await call("POST", "/submissions", 400, { ...payload, problemId: independent.id }, userToken);
    assert.deepEqual(await call("GET", "/submissions", 200, undefined, userToken), []);
    const submission = await call("POST", "/submissions", 201, payload, userToken);
    assert.equal(submission.status, "pending");
    const address = `/submissions/${submission.id}`;
    assert.equal((await call("PUT", address, 200, { source: "print(2 + 3)" }, userToken)).source, "print(2 + 3)");
    assert.deepEqual(await call("GET", "/submissions", 200, undefined, otherToken), []);
    await call("GET", address, 403, undefined, otherToken);
    assert.equal((await call("PUT", address, 200, { status: "accepted" }, adminToken)).status, "accepted");
    await call("PUT", address, 400, { source: "print(5)" }, userToken);
    await call("DELETE", address, 200, undefined, userToken);
    await call("GET", address, 404, undefined, userToken);
    await call("DELETE", `/contests/${c.id}`, 200, undefined, adminToken);
    await call("DELETE", `/problems/${p.id}`, 200, undefined, adminToken);
    console.log("OK submissions, ownership, verdict and deletion");
  } finally {
    child.kill();
    try { await exited; } finally {
      try { await conn.dropDatabase(); } finally { await conn.close(); }
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
