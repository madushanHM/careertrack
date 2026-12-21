import { test, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
test("production migration restricts rows and protects history", async () => {
  const db = new PGlite();
  const a = randomUUID(),
    b = randomUUID();
  try {
    await db.exec(`create role anon; create role authenticated;create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql stable as $$select current_setting('app.uid')::uuid$$;
grant usage on schema auth to authenticated;`);
    await db.exec(readFileSync("migrations/001.sql", "utf8"));
    await db.exec(`set role authenticated; set app.uid='${a}';
insert into applications(company,title,stage) values('Example','Engineer','Saved');
update applications set stage='Applied';`);
    expect((await db.query("select * from activity")).rows).toHaveLength(2);
    await expect(db.exec("delete from activity")).rejects.toThrow();
    await db.exec(`set app.uid='${b}';delete from applications;`);
    for (const table of ["applications", "activity"])
      expect((await db.query("select * from " + table)).rows).toHaveLength(0);
    await db.exec(`set app.uid='${a}';delete from applications;`);
    expect((await db.query("select * from activity")).rows).toHaveLength(3);
  } finally {
    await db.close();
  }
}, 120000);
