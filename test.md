Step 10: Verify Everything & Go Live
Run these commands in PowerShell inside vms-portal:
Run unit & reporting & Excel tests (~1 second):
Powershell
npm test
Verify Next.js production build (catches any Suspense / Cache Components / lint issues):
Powershell
npm run build
Publish rules in Firebase Console:
Paste firestore.rules into Firestore Database → Rules → Publish.
Paste storage.rules into Storage → Rules → Publish.
Initialize V2 Data:
Log in as rajesh@axxonhr.com, visit /admin/seed:
Click Run V2 Master Seed (creates the 9 clients, 4 internal recruiters, 6 approved agencies, and removes the old 11 V1 seeded agencies).
Optionally click Wipe Requirements & Candidates to start clean, and Seed Sample V2 Test Data if you want instant test data on the dashboard.
Run Playwright E2E tests:
Powershell
# Smoke tests:
npm run test:e2e

# Full authenticated E2E (optional, in PowerShell):
$env:E2E_ADMIN_EMAIL="rajesh@axxonhr.com"
$env:E2E_ADMIN_PASSWORD="your-password"
npm run test:e2e
Let me know if npm test or npm run build reports anything on your machine and we'll fix it right away!