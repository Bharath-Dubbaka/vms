# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: vms.spec.js >> 2. Complete V2 Visual Flow (Admin + Onboarding) >> full end-to-end: reqs, passport dedupe, internal+agency submit, all stages + local skip + backout, dashboard, clients, sidebar, Excel, and onboard form
- Location: tests\e2e\vms.spec.js:41:4

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByLabel('Sidebar')
Expected: 0
Received: 1
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" getByLabel('Sidebar') with timeout 5000ms
  - waiting for getByLabel('Sidebar')
    14 × locator resolved to 1 element
       - unexpected value "1"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e4]:
    - generic [ref=e5]:
      - generic [ref=e6]:
        - button "Open sidebar" [ref=e7]: ☰
        - generic [ref=e8]:
          - heading "Management Reporting Hub" [level=1] [ref=e9]
          - paragraph [ref=e10]: Click any metric, status, recruiter, or client to drill down · Export anytime to Excel
      - generic [ref=e11]:
        - generic [ref=e12]:
          - button "⬇ Export Full Report (.xlsx)" [ref=e13]
          - link "+ New requirement" [ref=e14] [cursor=pointer]:
            - /url: /requirements?new=1
        - button "Notifications" [ref=e16]:
          - text: 🔔
          - generic [ref=e17]: "4"
    - generic [ref=e18]:
      - generic [ref=e19]:
        - button "Today" [ref=e20]
        - button "This Week" [ref=e21]
        - button "Last Week" [ref=e22]
        - button "This Month" [ref=e23]
        - button "Last Month" [ref=e24]
        - button "All Time" [ref=e25]
        - button "Custom Date/Time" [ref=e26]
        - button "Reset all filters" [ref=e27]
      - generic [ref=e28]:
        - combobox [ref=e29]:
          - 'option "Date Basis: Submission Date" [selected]'
          - 'option "Date Basis: Status Activity"'
          - 'option "Date Basis: Last Updated"'
          - 'option "Date Basis: Interview Date"'
          - 'option "Date Basis: Expected Joining Date"'
          - 'option "Date Basis: Travel Date"'
          - 'option "Date Basis: Joined Date"'
        - combobox [ref=e30]:
          - 'option "Collar: All (WC & BC)" [selected]'
          - option "WC (White Collar)"
          - option "BC (Blue Collar)"
        - combobox [ref=e31]:
          - 'option "Client: All" [selected]'
          - option "Axxon Engineering"
          - option "Axxon HR Solutions (Internal)"
          - option "Baker Hughes"
          - option "Camber Electromechanical"
          - option "Camber Oil Field"
          - option "Hemitto"
          - option "Hitachi"
          - option "Simens"
          - option "Yokogawa"
        - combobox [ref=e32]:
          - 'option "Requirement: All" [selected]'
          - option "Screw Driver BC spl"
          - option "Screw driver spl"
          - option "E2E Test Engineer 693038"
          - option "Pipe Fitter & Welder"
          - option "HR Coordinator"
          - option "Senior Electrical Engineer"
        - combobox [ref=e33]:
          - 'option "Submitter: All Sources" [selected]'
          - option "All Internal Recruiters"
          - option "All Agencies"
          - option "Athira K Balan"
          - option "Freedy Paulose"
          - option "Mathew PC"
          - option "Rajesh Bhupathi"
          - option "Al Humaid HR Consultancy"
          - option "Ashlin test"
          - option "Cansun"
          - option "dvgTest"
          - option "EN International"
          - option "Hirelink"
          - option "Job N Tree"
          - option "Mathew test"
          - option "Pathfinders"
          - option "Test10"
          - option "test3"
          - option "Test4AGENCY"
          - option "TestAgency"
        - combobox [ref=e34]:
          - option "All statuses" [selected]
          - option "Submission"
          - option "Interviews"
          - option "Paperworks (Offer requested)"
          - option "Offer accepted & Notice"
          - option "Mobilization (Visa / Ticket / Travel / Pickup)"
          - option "All Onboarding (Offer accepted → Joined)"
          - option "Joined"
          - option "Rejected / Declined / Backout"
          - option "Submission"
          - option "Interview requested"
          - option "Interview scheduled"
          - option "Interview completed – Salary confirmation pending"
          - option "Interview Rejected"
          - option "Offer requested"
          - option "Offer accepted"
          - option "Offer Declined"
          - option "Serving Notice Period"
          - option "Visa Applied"
          - option "Awaiting Ticket"
          - option "Travel date"
          - option "Pickup Allocation"
          - option "Joined"
          - option "Backout / Dropped"
      - textbox "Quick search candidate name, passport number, phone, email, recruiter/agency, client..." [ref=e35]
    - generic [ref=e36]:
      - button [ref=e37]:
        - generic [ref=e38]:
          - paragraph [ref=e39]: Requirements (WC / BC)
          - paragraph [ref=e40]: 6 (4 WC · 2 BC)
          - paragraph [ref=e41]: Click to inspect →
      - button [ref=e42]:
        - generic [ref=e43]:
          - paragraph [ref=e44]: Total Submissions
          - paragraph [ref=e45]: "13"
          - paragraph [ref=e46]: Click to inspect →
      - button [ref=e47]:
        - generic [ref=e48]:
          - paragraph [ref=e49]: Active Interviews
          - paragraph [ref=e50]: "1"
          - paragraph [ref=e51]: Click to inspect →
      - button [ref=e52]:
        - generic [ref=e53]:
          - paragraph [ref=e54]: Paperworks (Offer Req)
          - paragraph [ref=e55]: "1"
          - paragraph [ref=e56]: Click to inspect →
      - button [ref=e57]:
        - generic [ref=e58]:
          - paragraph [ref=e59]: Offer Accepted & Notice
          - paragraph [ref=e60]: "2"
          - paragraph [ref=e61]: Click to inspect →
      - button [ref=e62]:
        - generic [ref=e63]:
          - paragraph [ref=e64]: Mobilization (Visa/Ticket/Travel)
          - paragraph [ref=e65]: "3"
          - paragraph [ref=e66]: Click to inspect →
      - button [ref=e67]:
        - generic [ref=e68]:
          - paragraph [ref=e69]: Joined
          - paragraph [ref=e70]: "1"
          - paragraph [ref=e71]: Click to inspect →
      - button [ref=e72]:
        - generic [ref=e73]:
          - paragraph [ref=e74]: Rejected / Declined / Backout
          - paragraph [ref=e75]: "1"
          - paragraph [ref=e76]: Click to inspect →
    - generic [ref=e77]:
      - button "15-Stage Pipeline & Requirements" [ref=e78]
      - button "Recruiter & Agency Matrix" [ref=e79]
      - button "Client & WC/BC Breakdown" [ref=e80]
      - button "Onboarding & Mobilization (6)" [ref=e81]
    - generic [ref=e82]:
      - generic [ref=e83]:
        - generic [ref=e84]:
          - heading "Pipeline Breakdown (Click any bar)" [level=2] [ref=e85]
          - link "Funnel →" [ref=e86] [cursor=pointer]:
            - /url: /analytics
        - generic [ref=e87]:
          - button "Submission 4" [ref=e88]:
            - generic [ref=e89]:
              - generic [ref=e90]: Submission
              - generic [ref=e91]: "4"
          - button "Interview requested 0" [ref=e94]:
            - generic [ref=e95]:
              - generic [ref=e96]: Interview requested
              - generic [ref=e97]: "0"
          - button "Interview scheduled 1" [ref=e99]:
            - generic [ref=e100]:
              - generic [ref=e101]: Interview scheduled
              - generic [ref=e102]: "1"
          - button "Interview completed – Salary confirmation pending 0" [ref=e105]:
            - generic [ref=e106]:
              - generic [ref=e107]: Interview completed – Salary confirmation pending
              - generic [ref=e108]: "0"
          - button "Interview Rejected 0" [ref=e110]:
            - generic [ref=e111]:
              - generic [ref=e112]: Interview Rejected
              - generic [ref=e113]: "0"
          - button "Offer requested 1" [ref=e115]:
            - generic [ref=e116]:
              - generic [ref=e117]: Offer requested
              - generic [ref=e118]: "1"
          - button "Offer accepted 1" [ref=e121]:
            - generic [ref=e122]:
              - generic [ref=e123]: Offer accepted
              - generic [ref=e124]: "1"
          - button "Offer Declined 0" [ref=e127]:
            - generic [ref=e128]:
              - generic [ref=e129]: Offer Declined
              - generic [ref=e130]: "0"
          - button "Serving Notice Period 1" [ref=e132]:
            - generic [ref=e133]:
              - generic [ref=e134]: Serving Notice Period
              - generic [ref=e135]: "1"
          - button "Visa Applied 1" [ref=e138]:
            - generic [ref=e139]:
              - generic [ref=e140]: Visa Applied
              - generic [ref=e141]: "1"
          - button "Awaiting Ticket 0" [ref=e144]:
            - generic [ref=e145]:
              - generic [ref=e146]: Awaiting Ticket
              - generic [ref=e147]: "0"
          - button "Travel date 1" [ref=e149]:
            - generic [ref=e150]:
              - generic [ref=e151]: Travel date
              - generic [ref=e152]: "1"
          - button "Pickup Allocation 1" [ref=e155]:
            - generic [ref=e156]:
              - generic [ref=e157]: Pickup Allocation
              - generic [ref=e158]: "1"
          - button "Joined 1" [ref=e161]:
            - generic [ref=e162]:
              - generic [ref=e163]: Joined
              - generic [ref=e164]: "1"
          - button "Backout / Dropped 1" [ref=e167]:
            - generic [ref=e168]:
              - generic [ref=e169]: Backout / Dropped
              - generic [ref=e170]: "1"
      - generic [ref=e173]:
        - generic [ref=e174]:
          - heading "Filtered Requirements (6)" [level=2] [ref=e175]
          - link "View all →" [ref=e176] [cursor=pointer]:
            - /url: /requirements
        - generic [ref=e177]:
          - link "Screw Driver BC spl BC Yokogawa · Abu dubai Open 0/1 joined · 4 subs · 0 paperworks" [ref=e178] [cursor=pointer]:
            - /url: /requirements/FK74BaIVmlIXQHmh2PV2
            - generic [ref=e179]:
              - generic [ref=e180]:
                - generic [ref=e181]:
                  - paragraph [ref=e182]: Screw Driver BC spl
                  - generic [ref=e183]: BC
                - paragraph [ref=e184]: Yokogawa · Abu dubai
              - generic [ref=e185]: Open
            - generic [ref=e186]:
              - generic [ref=e188]: 0/1 joined
              - generic [ref=e189]: · 4 subs
              - generic [ref=e190]: · 0 paperworks
          - link "Screw driver spl WC Yokogawa · Abu dhubai Open 0/1 joined · 0 subs · 0 paperworks" [ref=e191] [cursor=pointer]:
            - /url: /requirements/UOOyFinMNZn2KA3awfsQ
            - generic [ref=e192]:
              - generic [ref=e193]:
                - generic [ref=e194]:
                  - paragraph [ref=e195]: Screw driver spl
                  - generic [ref=e196]: WC
                - paragraph [ref=e197]: Yokogawa · Abu dhubai
              - generic [ref=e198]: Open
            - generic [ref=e199]:
              - generic [ref=e201]: 0/1 joined
              - generic [ref=e202]: · 0 subs
              - generic [ref=e203]: · 0 paperworks
          - link "E2E Test Engineer 693038 WC Simens · Dubai Open 0/1 joined · 0 subs · 0 paperworks" [ref=e204] [cursor=pointer]:
            - /url: /requirements/Y1tsW9yaRYl0uV4sKyvp
            - generic [ref=e205]:
              - generic [ref=e206]:
                - generic [ref=e207]:
                  - paragraph [ref=e208]: E2E Test Engineer 693038
                  - generic [ref=e209]: WC
                - paragraph [ref=e210]: Simens · Dubai
              - generic [ref=e211]: Open
            - generic [ref=e212]:
              - generic [ref=e214]: 0/1 joined
              - generic [ref=e215]: · 0 subs
              - generic [ref=e216]: · 0 paperworks
          - link "Pipe Fitter & Welder BC Baker Hughes · Jebel Ali Open 0/12 joined · 5 subs · 0 paperworks" [ref=e217] [cursor=pointer]:
            - /url: /requirements/sample-bc-baker
            - generic [ref=e218]:
              - generic [ref=e219]:
                - generic [ref=e220]:
                  - paragraph [ref=e221]: Pipe Fitter & Welder
                  - generic [ref=e222]: BC
                - paragraph [ref=e223]: Baker Hughes · Jebel Ali
              - generic [ref=e224]: Open
            - generic [ref=e225]:
              - generic [ref=e227]: 0/12 joined
              - generic [ref=e228]: · 5 subs
              - generic [ref=e229]: · 0 paperworks
          - link "HR Coordinator WC Axxon HR Solutions (Internal) · Kochi Open 0/2 joined · 1 subs · 0 paperworks" [ref=e230] [cursor=pointer]:
            - /url: /requirements/sample-wc-internal
            - generic [ref=e231]:
              - generic [ref=e232]:
                - generic [ref=e233]:
                  - paragraph [ref=e234]: HR Coordinator
                  - generic [ref=e235]: WC
                - paragraph [ref=e236]: Axxon HR Solutions (Internal) · Kochi
              - generic [ref=e237]: Open
            - generic [ref=e238]:
              - generic [ref=e240]: 0/2 joined
              - generic [ref=e241]: · 1 subs
              - generic [ref=e242]: · 0 paperworks
          - link "Senior Electrical Engineer WC Simens · Abu Dhabi Open 1/4 joined · 3 subs · 1 paperworks" [ref=e243] [cursor=pointer]:
            - /url: /requirements/sample-wc-simens
            - generic [ref=e244]:
              - generic [ref=e245]:
                - generic [ref=e246]:
                  - paragraph [ref=e247]: Senior Electrical Engineer
                  - generic [ref=e248]: WC
                - paragraph [ref=e249]: Simens · Abu Dhabi
              - generic [ref=e250]: Open
            - generic [ref=e251]:
              - generic [ref=e254]: 1/4 joined
              - generic [ref=e255]: · 3 subs
              - generic [ref=e256]: · 1 paperworks
  - button "Open Next.js Dev Tools" [ref=e262] [cursor=pointer]
  - alert [ref=e266]: Welcome back
```

# Test source

```ts
  1   | import { test, expect } from "@playwright/test";
  2   | 
  3   | const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
  4   | const ADMIN_PASS = process.env.E2E_ADMIN_PASSWORD;
  5   | 
  6   | const DUMMY_PDF = {
  7   |    name: "test-resume.pdf",
  8   |    mimeType: "application/pdf",
  9   |    buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"),
  10  | };
  11  | 
  12  | test.describe("1. Public Smoke Tests", () => {
  13  |    test("public pages & invalid onboarding token render cleanly", async ({
  14  |       page,
  15  |    }) => {
  16  |       await page.goto("/");
  17  |       await expect(page.getByText("AXXON VMS")).toBeVisible();
  18  | 
  19  |       await page.goto("/login");
  20  |       await expect(page.getByText("Welcome back")).toBeVisible();
  21  | 
  22  |       await page.goto("/signup");
  23  |       await expect(page.getByText("Create your account")).toBeVisible();
  24  | 
  25  |       await page.goto("/forgot-password");
  26  |       await expect(page.getByText("Reset your password")).toBeVisible();
  27  | 
  28  |       await page.goto("/onboard/non-existent-token-check");
  29  |       await expect(
  30  |          page.getByText("This onboarding link is invalid or has expired."),
  31  |       ).toBeVisible();
  32  |    });
  33  | });
  34  | 
  35  | test.describe("2. Complete V2 Visual Flow (Admin + Onboarding)", () => {
  36  |    test.skip(
  37  |       !ADMIN_EMAIL || !ADMIN_PASS,
  38  |       "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run full E2E tests",
  39  |    );
  40  | 
  41  |    test("full end-to-end: reqs, passport dedupe, internal+agency submit, all stages + local skip + backout, dashboard, clients, sidebar, Excel, and onboard form", async ({
  42  |       page,
  43  |       browser,
  44  |    }) => {
  45  |       const uid = Date.now().toString().slice(-6);
  46  |       const reqTitle = `Auto Engineer ${uid}`;
  47  |       const pp1 = `AUTO${uid}1`;
  48  |       const pp2 = `LOC${uid}2`;
  49  |       const pp3 = `DRP${uid}3`;
  50  | 
  51  |       const dateIn = (days) =>
  52  |          new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  53  | 
  54  |       // Login as Rajesh
  55  |       await page.goto("/login");
  56  |       await page.getByPlaceholder("you@company.com").fill(ADMIN_EMAIL);
  57  |       await page.getByPlaceholder("••••••••").fill(ADMIN_PASS);
  58  |       await page.getByRole("button", { name: "Log in" }).click();
  59  |       await page.waitForURL("**/dashboard");
  60  | 
  61  |       // 1. Test Collapsible Sidebar + Clients Page
  62  |       await page.getByRole("button", { name: "Close sidebar" }).click();
> 63  |       await expect(page.getByLabel("Sidebar")).toHaveCount(0);
      |                                                ^ Error: expect(locator).toHaveCount(expected) failed
  64  |       await page.getByRole("button", { name: "Open sidebar" }).click();
  65  |       await expect(page.getByLabel("Sidebar")).toBeVisible();
  66  | 
  67  |       await page.getByRole("link", { name: "Clients" }).click();
  68  |       await page.waitForURL("**/clients");
  69  |       await expect(page.getByText("Simens")).toBeVisible();
  70  |       await expect(
  71  |          page.getByText("Axxon HR Solutions (Internal)"),
  72  |       ).toBeVisible();
  73  | 
  74  |       // 2. Create a WC Requirement assigned to Cansun + Mathew PC
  75  |       await page.goto("/requirements");
  76  |       await page.getByRole("button", { name: "+ New requirement" }).click();
  77  |       await page
  78  |          .getByPlaceholder("e.g. Senior Electrical Engineer")
  79  |          .fill(reqTitle);
  80  |       await page.getByPlaceholder("e.g. Abu Dhabi").fill("Dubai");
  81  |       await page
  82  |          .getByPlaceholder(
  83  |             "Responsibilities, skills, experience, salary range...",
  84  |          )
  85  |          .fill("Full automated V2 verification requirement description.");
  86  | 
  87  |       const dateInputs = page.locator('form input[type="date"]');
  88  |       await dateInputs.nth(0).fill(dateIn(15));
  89  |       await dateInputs.nth(1).fill(dateIn(25));
  90  |       await dateInputs.nth(2).fill(dateIn(5));
  91  |       await page.locator('form input[type="number"]').nth(2).fill("8");
  92  | 
  93  |       await page.getByRole("button", { name: "Select agencies" }).click();
  94  |       await page.getByLabel("Cansun").check();
  95  |       await page.locator("div.fixed.inset-0").click();
  96  | 
  97  |       await page
  98  |          .getByRole("button", { name: "Select internal recruiters" })
  99  |          .click();
  100 |       await page.getByLabel("Mathew PC").check();
  101 |       await page.locator("div.fixed.inset-0").click();
  102 | 
  103 |       await page.getByRole("button", { name: "Create requirement" }).click();
  104 |       await page.getByRole("link", { name: reqTitle }).click();
  105 |       await page.waitForURL("**/requirements/**");
  106 | 
  107 |       // 3. Submit Candidate 1 (Internal: Mathew PC) & test Passport Duplicate Guard
  108 |       await page.getByRole("button", { name: "+ Submit candidate" }).click();
  109 |       await page.getByPlaceholder("e.g. Z1234567").fill(pp1);
  110 |       await page.locator("form input:not([type])").first().fill("Arjun Auto");
  111 |       await page
  112 |          .locator('form input[type="email"]')
  113 |          .fill(`arjun${uid}@example.com`);
  114 |       await page.locator('form input[type="tel"]').fill("+91 9876543210");
  115 |       await page.locator('form input[type="file"]').setInputFiles(DUMMY_PDF);
  116 |       await page.getByRole("button", { name: "Submit candidate" }).click();
  117 |       await expect(page.getByText("Arjun Auto")).toBeVisible({
  118 |          timeout: 15000,
  119 |       });
  120 | 
  121 |       // Duplicate Passport must be blocked
  122 |       await page.getByRole("button", { name: "+ Submit candidate" }).click();
  123 |       await page.getByPlaceholder("e.g. Z1234567").fill(pp1);
  124 |       await page
  125 |          .locator("form input:not([type])")
  126 |          .first()
  127 |          .fill("Duplicate Auto");
  128 |       await page
  129 |          .locator('form input[type="email"]')
  130 |          .fill(`dup${uid}@example.com`);
  131 |       await page.locator('form input[type="tel"]').fill("+91 9876543211");
  132 |       await page.locator('form input[type="file"]').setInputFiles(DUMMY_PDF);
  133 |       await page.getByRole("button", { name: "Submit candidate" }).click();
  134 |       await expect(
  135 |          page.getByText(
  136 |             "A candidate with this Passport Number was already submitted for this requirement.",
  137 |          ),
  138 |       ).toBeVisible({ timeout: 10000 });
  139 |       await page.getByRole("button", { name: "Cancel" }).click();
  140 | 
  141 |       // 4. Advance Arjun Auto through ALL mobilization stages (Interview -> Paperworks -> Notice EJD -> Visa -> Ticket -> Travel -> Pickup -> Joined)
  142 |       const card1 = page
  143 |          .locator("div.overflow-hidden")
  144 |          .filter({ hasText: pp1 });
  145 |       const sel1 = card1.locator("select").first();
  146 | 
  147 |       await sel1.selectOption("Interview requested");
  148 |       await card1.getByRole("button", { name: "Save Update" }).click();
  149 |       await expect(
  150 |          card1.getByText("Interview requested").first(),
  151 |       ).toBeVisible();
  152 | 
  153 |       await sel1.selectOption("Interview scheduled");
  154 |       await card1
  155 |          .locator('input[type="datetime-local"]')
  156 |          .fill(`${dateIn(2)}T10:30`);
  157 |       await card1.getByRole("button", { name: "Save Update" }).click();
  158 |       await expect(
  159 |          card1.getByText("Interview scheduled").first(),
  160 |       ).toBeVisible();
  161 | 
  162 |       await sel1.selectOption(
  163 |          "Interview completed – Salary confirmation pending",
```