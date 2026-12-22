import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
  });
  page.setDefaultTimeout(15000);
  page.on("response", (r) => {
    if (r.request().method() === "PUT") console.log("Update", r.status());
  });
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await page.goto("http://127.0.0.1:3100");
  await page.locator(".line").last().waitFor();
  const shot = async (name) => {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    await page.screenshot({
      path: "screenshots/" + name + ".png",
      fullPage: true,
    });
  };
  await shot("dashboard");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  await page.setViewportSize({ width: 1600, height: 960 });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Board");
  await shot("board");
  await page
    .locator(".card")
    .first()
    .dragTo(page.locator(".board h2").nth(1), { steps: 12 });
  await page.locator(".board .panel").nth(1).getByText("Notion").waitFor();
  await click("Calendar");
  await shot("calendar");
  await click("Applications");
  const download = page.waitForEvent("download");
  await click("Export CSV");
  assert.equal((await download).suggestedFilename(), "CareerTrack.csv");
  await click("Add application");
  await page.fill("[name=company]", "TestCo");
  await page.fill("[name=title]", "Sample role");
  await click("Save application");
  await page.getByText("TestCo").click();
  await page.selectOption("dialog select", "Offer");
  await click("Save application");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.fill("[type=search]", "TestCo");
  await page
    .locator(".line .badge")
    .filter({ hasText: "Offer" })
    .first()
    .waitFor()
    .catch(() => assert.fail("Offer missing"));
  await page.getByText("TestCo").click();
  page.once("dialog", (d) => d.accept());
  await click("Delete");
  await page.getByText("TestCo").waitFor({ state: "hidden" });
  await click("Log out");
  await click("Create account");
  const email = crypto.randomUUID() + "@example.org",
    password = crypto.randomUUID();
  await page.fill("[type=email]", email);
  await page.fill("[type=password]", password);
  await click("Register");
  await page.getByText("No applications found").waitFor();
  await click("Log out");
  await page.fill("[type=email]", email);
  await page.fill("[type=password]", password);
  await click("Sign in");
  await page.getByText("No applications found").waitFor();
  await click("Log out");
  const requests = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/") || r.url().includes(".supabase.co"))
      requests.push(r.url());
  });
  await click("Explore demo");
  await page.getByText("Demo mode").waitFor();
  assert(page.url().endsWith("/?demo=1"));
  await click("Add application");
  await page.fill("[name=company]", "LocalOnly");
  await page.fill("[name=title]", "Test role");
  await click("Save application");
  await page.getByText("LocalOnly").click();
  await page.selectOption("dialog select", "Offer");
  await click("Save application");
  await click("Activity");
  await page.getByText("Moved Test role at LocalOnly · Offer").waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  await click("Reset");
  await page.getByText("Figma", { exact: true }).first().waitFor();
  assert.equal(await page.getByText("LocalOnly").count(), 0);
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 375),
  );
  assert.deepEqual(requests, []);
  await click("Exit demo");
  await page.getByRole("button", { name: "Sign in" }).waitFor();
} finally {
  await browser.close();
}
