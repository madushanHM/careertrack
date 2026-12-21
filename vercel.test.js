import { test, vi } from "vitest";
import request from "supertest";

test("Vercel serves production configuration and guards private routes", async () => {
  const url = "https://example.supabase.co";
  const key = "sb_publishable_" + "fixture";
  vi.stubEnv("SUPABASE_URL", url);
  vi.stubEnv("SUPABASE_ANON_KEY", key);
  try {
    const { default: app } = await import("./api/index.js");
    await request(app).get("/api/config").expect(200, { url, key });
    await request(app).get("/api/applications").expect(401);
    await request(app).post("/api/auth/guest").expect(401);
  } finally {
    vi.unstubAllEnvs();
  }
});
