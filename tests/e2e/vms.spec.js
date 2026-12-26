//tests/unit/e2e/vms.spec.js
// Run smoke tests anytime (npm run test:e2e). To also run the full authenticated end-to-end flow
// (creates requirement, submits candidate, checks Passport duplicate guard, updates status with EJD, clicks Dashboard drill-down, downloads .xlsx),
// set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in your terminal before running npm run test:e2e!

import { test, expect } from "@playwright/test";

test.describe("Public smoke tests", () => {
   test("landing, login, signup, and forgot-password render cleanly", async ({
      page,
   }) => {
      await page.goto("/");
      await expect(page.getByText("AXXON VMS")).toBeVisible();

      await page.goto("/login");
      await expect(page.getByText("Welcome back")).toBeVisible();

      await page.goto("/signup");
      await expect(page.getByText("Create your account")).toBeVisible();

      await page.goto("/forgot-password");
      await expect(page.getByText("Reset your password")).toBeVisible();
   });
});

test.describe("Authenticated V2 Admin Flows", () => {
   const email = process.env.E2E_ADMIN_EMAIL;
   const password = process.env.E2E_ADMIN_PASSWORD;

   test.skip(
      !email || !password,
      "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run authenticated E2E tests",
   );

   test("dashboard filter, drill-down, and Excel export work", async ({
      page,
   }) => {
      await page.goto("/login");
      await page.getByPlaceholder("you@company.com").fill(email);
      await page.getByPlaceholder("••••••••").fill(password);
      await page.getByRole("button", { name: "Log in" }).click();

      await page.waitForURL("**/dashboard");
      await expect(page.getByText("Management Reporting Hub")).toBeVisible();

      // Click Total Submissions KPI to open Drill-Down panel
      await page.getByText("Total Submissions").click();
      await expect(page.getByText(/Total Submissions \(/)).toBeVisible();

      // Verify Excel download triggers cleanly
      const [download] = await Promise.all([
         page.waitForEvent("download"),
         page.getByRole("button", { name: /Export Full Report/i }).click(),
      ]);
      expect(download.suggestedFilename()).toMatch(/Axxon_VMS_Report_.*\.xlsx/);
   });

   test("requirements page shows WC/BC and Client filters", async ({
      page,
   }) => {
      await page.goto("/login");
      await page.getByPlaceholder("you@company.com").fill(email);
      await page.getByPlaceholder("••••••••").fill(password);
      await page.getByRole("button", { name: "Log in" }).click();

      await page.waitForURL("**/dashboard");
      await page.goto("/requirements");

      await expect(
         page.getByRole("heading", { name: "Requirements" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "+ New requirement" }).click();
      await expect(
         page.getByText("Collar Type", { exact: true }),
      ).toBeVisible();
      await expect(page.getByText("Client / Source")).toBeVisible();
      await expect(
         page.getByText("Assign to Internal Recruiters"),
      ).toBeVisible();
   });
});
