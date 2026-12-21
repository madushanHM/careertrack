import { test, expect } from "vitest";
import request from "supertest";
import { build } from "./server.js";
import { randomUUID } from "node:crypto";
const app = build(":memory:");
const path = "/api/applications";
const job = {
  company: "Sample",
  title: "Intern",
  location: "",
  salary: "",
  notes: "",
  url: "",
  interview: null,
  deadline: null,
  stage: "Applied",
};
async function account() {
  const creds = {
    email: randomUUID() + "@example.org",
    password: randomUUID(),
  };
  const { body } = await request(app)
    .post("/api/auth/register")
    .send(creds)
    .expect(200);
  return { auth: { Authorization: "Bearer " + body.token }, creds };
}
test("auth lifecycle", async () => {
  await request(app).get(path).expect(401);
  const { auth, creds } = await account();
  await request(app).post("/api/auth/logout").set(auth).send({}).expect(204);
  await request(app).get(path).set(auth).expect(401);
  await request(app).post("/api/auth/login").send(creds).expect(200);
});
test("CRUD, activity and account isolation", async () => {
  const { auth: a } = await account(),
    { auth: b } = await account();
  const call = (method, url, auth = a) => request(app)[method](url).set(auth);
  const { body } = await call("post", path).send(job).expect(201);
  const url = path + "/" + body.id;
  await call("get", path, b).expect(200, []);
  await call("get", "/api/activity", b).expect(200, []);
  await call("put", url, b).send(job).expect(404);
  await call("delete", url, b).expect(404);
  await call("put", url)
    .send({ ...job, stage: "Offer" })
    .expect(200);
  expect((await call("get", path)).body[0].stage).toBe("Offer");
  await call("delete", url).expect(204);
  await call("get", path).expect(200, []);
  expect((await call("get", "/api/activity")).body).toHaveLength(3);
});
test.each([
  { title: " " },
  { stage: "bogus" },
  { owner: randomUUID() },
  { deadline: "2026-02-30" },
  { url: "javascript:alert(1)" },
  { notes: "a".repeat(5001) },
])("reject invalid %o", async (bad) => {
  await request(app)
    .post(path)
    .set((await account()).auth)
    .send({ ...job, ...bad })
    .expect(400);
});
