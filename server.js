import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { createClient } from "@supabase/supabase-js";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, scryptSync, randomBytes } from "node:crypto";
import { z } from "zod";
process.loadEnvFile &&
  (await import("node:fs")).existsSync(".env") &&
  process.loadEnvFile();
const stages = [
  "Saved",
  "Applied",
  "Interview",
  "Offer",
  "Accepted",
  "Rejected",
];
const schema = z.strictObject({
  company: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(150),
  stage: z.enum(stages),
  salary: z.string().max(80),
  location: z.string().max(150),
  notes: z.string().max(5000),
  url: z.union([
    z.literal(""),
    z
      .url()
      .max(2000)
      .regex(/^https?:\/\/\S+$/),
  ]),
  interview: z.iso.datetime().nullable(),
  deadline: z.iso.date().nullable(),
});
export function build(file) {
  const app = express(),
    { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } = process.env;
  if (!file && (!url || !key))
    throw Error("Configure Supabase or run npm run demo");
  if (
    !file &&
    !key.startsWith("sb_publishable_") &&
    JSON.parse(
      Buffer.from(key.split(".")[1] || "", "base64url").toString() || "{}",
    ).role !== "anon"
  )
    throw Error("Only a Supabase publishable or anon key is allowed");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          connectSrc: ["'self'", ...(file ? [] : [new URL(url).origin])],
          upgradeInsecureRequests: null,
        },
      },
    }),
  );
  app.use("/api", express.json({ limit: "64kb" }), (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.get("/api/config", (req, res) =>
    res.json(file ? { demo: true } : { url, key }),
  );
  const db = file && new DatabaseSync(file);
  if (db) {
    db.exec(
      "create table if not exists users(email text primary key,salt text,hash text);create table if not exists sessions(token text primary key,email text,expires integer);create table if not exists jobs(id text primary key,email text,data text);create table if not exists events(email text,data text)",
    );
    const insert = (email, j) =>
      db
        .prepare("insert into jobs values(?,?,?)")
        .run(j.id, email, JSON.stringify(j));
    const event = (email, message, created) =>
      db
        .prepare("insert into events values(?,?)")
        .run(email, JSON.stringify({ message, created, id: randomUUID() }));
    if (!db.prepare("select id from jobs where email=?").get("guest")) {
      const date = (d, h = 10) => {
        const t = new Date();
        t.setDate(t.getDate() + d);
        t.setHours(h, 0, 0, 0);
        return t.toISOString();
      };
      const brands = [
        "Figma",
        "Stripe",
        "Notion",
        "Linear",
        "Spotify",
        "Google",
        "Airbnb",
        "Vercel",
        "Dropbox",
        "Slack",
        "GitHub",
        "Apple",
        "Uber",
        "Netflix",
        "Meta",
        "Asana",
        "Amazon",
        "Shopify",
        "Discord",
        "Adobe",
        "Pinterest",
        "Tesla",
        "Atlassian",
        "Zoom",
      ];
      brands.forEach((company, i) => {
        const title = [
            "Product Designer",
            "Frontend Engineer",
            "Design Intern",
            "Software Engineer",
            "UX Designer",
            "Product Manager",
          ][i % 6],
          stage =
            stages[
              [
                2, 1, 0, 3, 1, 2, 1, 0, 5, 1, 2, 0, 1, 5, 3, 1, 1, 2, 5, 1, 4,
                0, 1, 5,
              ][i]
            ];
        const j = {
          id: randomUUID(),
          company,
          title,
          stage,
          salary: "",
          notes: "",
          url: "",
          location: [
            "San Francisco, CA",
            "Remote",
            "New York, NY",
            "Remote",
            "London, UK",
          ][i % 5],
          created: date(-Math.floor(i * 1.2) - 1),
          updated: date(-Math.floor(i * 1.2) - 1),
          interview:
            stage === "Interview"
              ? date(i === 0 ? 1 : i === 5 ? 3 : i, i === 5 ? 14 : 10)
              : null,
          deadline: stage === "Saved" ? date(i).slice(0, 10) : null,
        };
        insert("guest", j);
        event(
          "guest",
          "Added " + title + " at " + company + " · " + stage,
          j.created,
        );
      });
    }
    app.post(
      "/api/auth/:action",
      rateLimit({ limit: 30, windowMs: 60000 }),
      (req, res) => {
        const action = req.params.action;
        let email = "guest";
        if (action === "logout") {
          db.prepare("delete from sessions where token=?").run(
            req.headers.authorization?.slice(7) || "",
          );
          return res.sendStatus(204);
        }
        if (action !== "guest") {
          const result = z
            .strictObject({
              email: z.email().max(254),
              password: z.string().min(10).max(128),
            })
            .safeParse(req.body);
          if (!result.success || !["login", "register"].includes(action))
            return res.sendStatus(400);
          email = result.data.email.toLowerCase();
          const user = db
              .prepare("select * from users where email=?")
              .get(email),
            salt = user?.salt || randomUUID(),
            hash = scryptSync(result.data.password, salt, 64).toString("hex");
          if (action === "register" && !user)
            db.prepare("insert into users values(?,?,?)").run(
              email,
              salt,
              hash,
            );
          else if (action !== "login" || hash !== user?.hash)
            return res.sendStatus(401);
        }
        const token = randomBytes(32).toString("hex");
        db.prepare("insert into sessions values(?,?,?)").run(
          token,
          email,
          Date.now() + 86400000,
        );
        res.json({ token, email });
      },
    );
    app.locals.local = { db, event, insert };
  }
  app.use("/api", async (req, res, next) => {
    const token = req.headers.authorization?.match(
      /^Bearer (\S{1,8192})$/,
    )?.[1];
    if (!token) return res.sendStatus(401);
    if (db)
      req.email = db
        .prepare("select email from sessions where token=? and expires>?")
        .get(token, Date.now())?.email;
    else {
      req.client = createClient(url, key, {
        global: { headers: { Authorization: "Bearer " + token } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      req.email = (await req.client.auth.getUser(token)).data.user?.email;
    }
    if (!req.email) return res.sendStatus(401);
    next();
  });
  for (const name of ["applications", "activity"])
    app.get("/api/" + name, async (req, res) => {
      if (db)
        return res.json(
          db
            .prepare(
              "select data from " +
                (name === "activity" ? "events" : "jobs") +
                " where email=?",
            )
            .all(req.email)
            .map((r) => JSON.parse(r.data)),
        );
      const rows = [];
      for (let i = 0; ; i += 500) {
        const { data, error } = await req.client
          .from(name)
          .select("*")
          .order("id")
          .range(i, i + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) break;
      }
      res.json(rows);
    });
  async function change(req, res) {
    const id = req.params.id,
      del = req.method === "DELETE",
      parsed = schema.safeParse(req.body);
    if ((id && !z.uuid().safeParse(id).success) || (!del && !parsed.success))
      return res.sendStatus(400);
    let job;
    if (db) {
      const email = req.email,
        old =
          id &&
          db
            .prepare("select data from jobs where id=? and email=?")
            .get(id, email);
      if (id && !old) return res.sendStatus(404);
      const before = old && JSON.parse(old.data),
        now = new Date().toISOString();
      job = del
        ? before
        : {
            ...parsed.data,
            id: id || randomUUID(),
            created: before?.created || now,
            updated: now,
          };
      db.exec("begin");
      try {
        if (id)
          db.prepare("delete from jobs where id=? and email=?").run(id, email);
        if (!del) app.locals.local.insert(email, job);
        app.locals.local.event(
          email,
          (del
            ? "Deleted"
            : id
              ? before.stage === job.stage
                ? "Updated"
                : "Moved"
              : "Added") +
            " " +
            job.title +
            " at " +
            job.company +
            " · " +
            job.stage,
          now,
        );
        db.exec("commit");
      } catch (e) {
        db.exec("rollback");
        throw e;
      }
    } else {
      const table = req.client.from("applications");
      const { data, error } = await (
        del
          ? table.delete().eq("id", id)
          : id
            ? table.update(parsed.data).eq("id", id)
            : table.insert(parsed.data)
      )
        .select()
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.sendStatus(404);
      job = data;
    }
    res.status(del ? 204 : id ? 200 : 201).json(job);
  }
  app.post("/api/applications", change);
  app.route("/api/applications/:id").put(change).delete(change);
  app.use(express.static("dist"));
  app.use((err, req, res, next) =>
    res.sendStatus(err.status === 400 ? 400 : err.status === 413 ? 413 : 500),
  );
  return app;
}
if (import.meta.main) {
  const demo = process.argv.includes("--demo");
  build(demo ? process.env.DEMO_DB || "demo.sqlite" : null).listen(
    Number(process.env.PORT || 3000),
    demo ? "127.0.0.1" : "0.0.0.0",
    () => console.log("CareerTrack listening"),
  );
}
