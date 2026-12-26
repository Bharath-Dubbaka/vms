import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASS = process.env.E2E_ADMIN_PASSWORD;

const DUMMY_PDF = {
   name: "test-resume.pdf",
   mimeType: "application/pdf",
   buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"),
};

test.describe("1. Public Smoke Tests", () => {
   test("public pages & invalid onboarding token render cleanly", async ({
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

      await page.goto("/onboard/non-existent-token-check");
      await expect(
         page.getByText("This onboarding link is invalid or has expired."),
      ).toBeVisible();
   });
});

test.describe("2. Complete V2 Visual Flow (Admin + Onboarding)", () => {
   test.skip(
      !ADMIN_EMAIL || !ADMIN_PASS,
      "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run full E2E tests",
   );

   test("full end-to-end: reqs, passport dedupe, internal+agency submit, all stages + local skip + backout, dashboard, clients, sidebar, Excel, and onboard form", async ({
      page,
      browser,
   }) => {
      const uid = Date.now().toString().slice(-6);
      const reqTitle = `Auto Engineer ${uid}`;
      const pp1 = `AUTO${uid}1`;
      const pp2 = `LOC${uid}2`;
      const pp3 = `DRP${uid}3`;

      const dateIn = (days) =>
         new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

      // Login as Rajesh
      await page.goto("/login");
      await page.getByPlaceholder("you@company.com").fill(ADMIN_EMAIL);
      await page.getByPlaceholder("••••••••").fill(ADMIN_PASS);
      await page.getByRole("button", { name: "Log in" }).click();
      await page.waitForURL("**/dashboard");

      // 1. Test Collapsible Sidebar + Clients Page
      await page.getByRole("button", { name: "Close sidebar" }).click();
      await expect(page.getByLabel("Sidebar")).toHaveCount(0);
      await page.getByRole("button", { name: "Open sidebar" }).click();
      await expect(page.getByLabel("Sidebar")).toBeVisible();

      await page.getByRole("link", { name: "Clients" }).click();
      await page.waitForURL("**/clients");
      await expect(page.getByText("Simens")).toBeVisible();
      await expect(
         page.getByText("Axxon HR Solutions (Internal)"),
      ).toBeVisible();

      // 2. Create a WC Requirement assigned to Cansun + Mathew PC
      await page.goto("/requirements");
      await page.getByRole("button", { name: "+ New requirement" }).click();
      await page
         .getByPlaceholder("e.g. Senior Electrical Engineer")
         .fill(reqTitle);
      await page.getByPlaceholder("e.g. Abu Dhabi").fill("Dubai");
      await page
         .getByPlaceholder(
            "Responsibilities, skills, experience, salary range...",
         )
         .fill("Full automated V2 verification requirement description.");

      const dateInputs = page.locator('form input[type="date"]');
      await dateInputs.nth(0).fill(dateIn(15));
      await dateInputs.nth(1).fill(dateIn(25));
      await dateInputs.nth(2).fill(dateIn(5));
      await page.locator('form input[type="number"]').nth(2).fill("8");

      await page.getByRole("button", { name: "Select agencies" }).click();
      await page.getByLabel("Cansun").check();
      await page.locator("div.fixed.inset-0").click();

      await page
         .getByRole("button", { name: "Select internal recruiters" })
         .click();
      await page.getByLabel("Mathew PC").check();
      await page.locator("div.fixed.inset-0").click();

      await page.getByRole("button", { name: "Create requirement" }).click();
      await page.getByRole("link", { name: reqTitle }).click();
      await page.waitForURL("**/requirements/**");

      // 3. Submit Candidate 1 (Internal: Mathew PC) & test Passport Duplicate Guard
      await page.getByRole("button", { name: "+ Submit candidate" }).click();
      await page.getByPlaceholder("e.g. Z1234567").fill(pp1);
      await page.locator("form input:not([type])").first().fill("Arjun Auto");
      await page
         .locator('form input[type="email"]')
         .fill(`arjun${uid}@example.com`);
      await page.locator('form input[type="tel"]').fill("+91 9876543210");
      await page.locator('form input[type="file"]').setInputFiles(DUMMY_PDF);
      await page.getByRole("button", { name: "Submit candidate" }).click();
      await expect(page.getByText("Arjun Auto")).toBeVisible({
         timeout: 15000,
      });

      // Duplicate Passport must be blocked
      await page.getByRole("button", { name: "+ Submit candidate" }).click();
      await page.getByPlaceholder("e.g. Z1234567").fill(pp1);
      await page
         .locator("form input:not([type])")
         .first()
         .fill("Duplicate Auto");
      await page
         .locator('form input[type="email"]')
         .fill(`dup${uid}@example.com`);
      await page.locator('form input[type="tel"]').fill("+91 9876543211");
      await page.locator('form input[type="file"]').setInputFiles(DUMMY_PDF);
      await page.getByRole("button", { name: "Submit candidate" }).click();
      await expect(
         page.getByText(
            "A candidate with this Passport Number was already submitted for this requirement.",
         ),
      ).toBeVisible({ timeout: 10000 });
      await page.getByRole("button", { name: "Cancel" }).click();

      // 4. Advance Arjun Auto through ALL mobilization stages (Interview -> Paperworks -> Notice EJD -> Visa -> Ticket -> Travel -> Pickup -> Joined)
      const card1 = page
         .locator("div.overflow-hidden")
         .filter({ hasText: pp1 });
      const sel1 = card1.locator("select").first();

      await sel1.selectOption("Interview requested");
      await card1.getByRole("button", { name: "Save Update" }).click();
      await expect(
         card1.getByText("Interview requested").first(),
      ).toBeVisible();

      await sel1.selectOption("Interview scheduled");
      await card1
         .locator('input[type="datetime-local"]')
         .fill(`${dateIn(2)}T10:30`);
      await card1.getByRole("button", { name: "Save Update" }).click();
      await expect(
         card1.getByText("Interview scheduled").first(),
      ).toBeVisible();

      await sel1.selectOption(
         "Interview completed – Salary confirmation pending",
      );
      await card1.getByRole("button", { name: "Save Update" }).click();

      await sel1.selectOption("Offer requested");
      await card1.getByRole("button", { name: "Save Update" }).click();

      await sel1.selectOption("Offer accepted");
      await card1.getByRole("button", { name: "Save Update" }).click();

      await sel1.selectOption("Serving Notice Period");
      await card1.locator('input[type="date"]').fill(dateIn(10));
      await card1.getByRole("button", { name: "Save Update" }).click();
      await expect(card1.getByText(`EJD: ${dateIn(10)}`)).toBeVisible();

      await sel1.selectOption("Visa Applied");
      await card1.getByRole("button", { name: "Save Update" }).click();

      await sel1.selectOption("Awaiting Ticket");
      await card1.getByRole("button", { name: "Save Update" }).click();

      await sel1.selectOption("Travel date");
      await card1.locator('input[type="date"]').fill(dateIn(5));
      await card1.getByRole("button", { name: "Save Update" }).click();
      await expect(card1.getByText(`Travel: ${dateIn(5)}`)).toBeVisible();

      await sel1.selectOption("Pickup Allocation");
      await card1
         .getByPlaceholder("Driver name, airport terminal, time...")
         .fill("Driver Ali T3 09:00");
      await card1.getByRole("button", { name: "Save Update" }).click();
      await expect(
         card1.getByText("Pickup: Driver Ali T3 09:00"),
      ).toBeVisible();

      await sel1.selectOption("Joined");
      await card1.getByRole("button", { name: "Save Update" }).click();
      await expect(card1.getByText("Joined").first()).toBeVisible();

      // 5. Submit Candidate 2 on behalf of Cansun (Agency) & test Local Skip straight to Joined
      await page.getByRole("button", { name: "+ Submit candidate" }).click();
      await page.locator("form select").first().selectOption("agency");
      await page.locator("form select").nth(1).selectOption("cansun");
      await page.getByPlaceholder("e.g. Z1234567").fill(pp2);
      await page.locator("form input:not([type])").first().fill("Vikram Local");
      await page
         .locator('form input[type="email"]')
         .fill(`vikram${uid}@example.com`);
      await page.locator('form input[type="tel"]').fill("+91 9876543222");
      await page.locator('form input[type="file"]').setInputFiles(DUMMY_PDF);
      await page.getByRole("button", { name: "Submit candidate" }).click();
      await expect(page.getByText("Vikram Local")).toBeVisible({
         timeout: 15000,
      });

      const card2 = page
         .locator("div.overflow-hidden")
         .filter({ hasText: pp2 });
      const sel2 = card2.locator("select").first();
      await sel2.selectOption("Interview scheduled");
      await card2
         .locator('input[type="datetime-local"]')
         .fill(`${dateIn(1)}T14:00`);
      await card2.getByRole("button", { name: "Save Update" }).click();
      await sel2.selectOption(
         "Interview completed – Salary confirmation pending",
      );
      await card2.getByRole("button", { name: "Save Update" }).click();
      await sel2.selectOption("Offer requested");
      await card2.getByRole("button", { name: "Save Update" }).click();
      await sel2.selectOption("Offer accepted");
      await card2.getByRole("button", { name: "Save Update" }).click();
      await sel2.selectOption("Joined");
      await card2.getByRole("button", { name: "Save Update" }).click();
      await expect(card2.getByText("Joined").first()).toBeVisible();

      // 6. Submit Candidate 3 & test Backout / Dropped requires >=5 char reason
      await page.getByRole("button", { name: "+ Submit candidate" }).click();
      await page.getByPlaceholder("e.g. Z1234567").fill(pp3);
      await page
         .locator("form input:not([type])")
         .first()
         .fill("Rohan Backout");
      await page
         .locator('form input[type="email"]')
         .fill(`rohan${uid}@example.com`);
      await page.locator('form input[type="tel"]').fill("+91 9876543233");
      await page.locator('form input[type="file"]').setInputFiles(DUMMY_PDF);
      await page.getByRole("button", { name: "Submit candidate" }).click();
      await expect(page.getByText("Rohan Backout")).toBeVisible({
         timeout: 15000,
      });

      const card3 = page
         .locator("div.overflow-hidden")
         .filter({ hasText: pp3 });
      await card3.locator("select").first().selectOption("Backout / Dropped");
      await card3.getByPlaceholder("Add remarks...").fill("no");
      await card3.getByRole("button", { name: "Save Update" }).click();
      await expect(
         card3.getByText(/Add a reason \(at least 5 characters\)/i),
      ).toBeVisible();
      await card3
         .getByPlaceholder("Add remarks...")
         .fill("Accepted counter offer locally");
      await card3.getByRole("button", { name: "Save Update" }).click();
      await expect(card3.getByText("Backout / Dropped").first()).toBeVisible();

      // 7. Verify Dashboard Reporting, Onboarding Tracker, Drill-down & Excel Export
      await page.goto("/dashboard");
      await page.getByRole("button", { name: "Today" }).click();
      await page
         .getByRole("button", { name: /Onboarding & Mobilization/i })
         .click();
      await expect(page.getByText("Arjun Auto")).toBeVisible();
      await expect(page.getByText("Vikram Local")).toBeVisible();

      await page.getByText("Total Submissions").first().click();
      await expect(page.getByText("Rohan Backout")).toBeVisible();

      const [download] = await Promise.all([
         page.waitForEvent("download"),
         page.getByRole("button", { name: /Export Full Report/i }).click(),
      ]);
      expect(download.suggestedFilename()).toMatch(/Axxon_VMS_Report_.*\.xlsx/);

      // 8. Test New Agency Invite + Public /onboard/[token] Submission (no login context)
      await page.goto("/agencies");
      await page.getByRole("button", { name: /Agency onboarding/i }).click();
      await page.getByPlaceholder("Agency name").fill(`Auto Agency ${uid}`);
      await page
         .getByPlaceholder("Agency contact email (becomes their login)")
         .fill(`autoagency+${uid}@example.com`);
      await page.getByRole("button", { name: "Create invite link" }).click();

      const inviteBanner = page.getByText(/Invite created and link copied/i);
      await expect(inviteBanner).toBeVisible();
      const bannerText = await inviteBanner.textContent();
      const onboardUrl = bannerText.match(/https?:\/\/\S+/)?.[0];
      expect(onboardUrl).toBeTruthy();

      const guestCtx = await browser.newContext();
      const guestPage = await guestCtx.newPage();
      await guestPage.goto(onboardUrl);
      await guestPage
         .getByPlaceholder("Registered office address")
         .fill("Office 402, Business Bay, Dubai, UAE");
      await guestPage.getByPlaceholder("License number").fill(`LIC-${uid}`);
      await guestPage.locator('input[type="date"]').fill(dateIn(365));
      await guestPage.getByPlaceholder("Name").first().fill("John Contact");
      await guestPage
         .getByPlaceholder("Email")
         .first()
         .fill(`john+${uid}@example.com`);
      await guestPage.getByPlaceholder("Phone").first().fill("+971 50 1234567");
      await guestPage.locator('input[type="file"]').setInputFiles(DUMMY_PDF);
      await expect(guestPage.getByText("Uploaded ✓")).toBeVisible({
         timeout: 15000,
      });
      await guestPage
         .getByRole("button", { name: "Submit for approval" })
         .click();
      await expect(
         guestPage.getByText(/Thank you\. Your details are submitted/i),
      ).toBeVisible({ timeout: 15000 });
      await guestCtx.close();
   });
});
