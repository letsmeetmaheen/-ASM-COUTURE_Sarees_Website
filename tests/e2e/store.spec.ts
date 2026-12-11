import { test, expect, type Page } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";

/**
 * End-to-end journeys against a running app (npm run build && npm start) with a freshly seeded DB.
 * Env: SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (admin login), E2E_SERVER_LOG (optional, to read dev emails).
 */
const ADMIN = { email: process.env.SEED_ADMIN_EMAIL ?? "admin@asmecouture.com", password: process.env.SEED_ADMIN_PASSWORD ?? "ChangeThis!2026" };
const uid = Date.now().toString(36);
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

async function fillCheckout(page: Page, email: string) {
  await page.getByLabel("Full name").fill("Nusrat Jahan");
  await page.getByLabel("Mobile number").fill("01712345678");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("District").selectOption("Dhaka");
  await page.getByLabel("Area / Thana").fill("Dhanmondi");
  await page.getByLabel("Full address").fill("House 12, Road 7A, Dhanmondi");
}
async function login(page: Page, email: string, password: string) {
  await page.goto("/account/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/account/login"));
}

test("guest: filter, add to bag, COD checkout with coupon, track order", async ({ page }) => {
  await page.goto("/shop?category=tangail");
  await expect(page.getByRole("heading", { name: "Nodi Tangail" })).toBeVisible();
  await page.goto("/shop?color=red&availability=in_stock&sort=price_asc");
  await expect(page.locator("article").first()).toBeVisible();

  await page.goto("/product/nodi-tangail-stripe");
  await page.getByRole("region", { name: "Purchase options" }).getByRole("button", { name: "Add to bag" }).click();
  const bag = page.getByRole("dialog", { name: "Shopping bag" });
  await expect(bag.getByText("Nodi Tangail")).toBeVisible();
  await bag.getByRole("link", { name: "Checkout" }).click();

  await expect(page).toHaveURL(/\/checkout$/);
  await fillCheckout(page, `guest-${uid}@example.com`);
  await page.getByPlaceholder("Coupon code").fill("WELCOME10");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("Code WELCOME10 applied.")).toBeVisible();
  await expect(page.getByText("−৳680")).toBeVisible(); // 10% of ৳6,800
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(page.getByRole("heading", { name: "Your order is placed." })).toBeVisible();
  const orderNo = (await page.locator("b.text-burgundy").first().textContent())!.trim();
  expect(orderNo).toMatch(/^AC\d+$/);
  await expect(page.getByText("৳6,240")).toBeVisible(); // 6,800 − 680 + 120 delivery

  await page.goto("/track");
  await page.getByLabel("Order number").fill(orderNo);
  await page.getByLabel("Phone used at checkout").fill("01712345678");
  await page.getByRole("button", { name: "Track" }).click();
  await expect(page.getByText("Order placed — cash on delivery")).toBeVisible();
});

test("customer: register, wishlist, checkout with saved address, order in account", async ({ page }) => {
  const email = `customer-${uid}@example.com`;
  await page.goto("/account/register");
  await page.getByLabel("Full name").fill("Farzana Rahman");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Elegance2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "My account" })).toBeVisible();

  await page.goto("/product/golap-rajshahi-silk-rose");
  const buy = page.getByRole("region", { name: "Purchase options" });
  await buy.getByRole("button", { name: "Wishlist" }).click();
  await expect(buy.getByRole("button", { name: "Saved" })).toBeVisible();
  await page.goto("/account/wishlist");
  await expect(page.getByRole("heading", { name: "Golap Rajshahi Silk" })).toBeVisible();

  await page.goto("/product/golap-rajshahi-silk-rose");
  await buy.getByRole("button", { name: "Champagne" }).click();
  await buy.getByRole("button", { name: "Buy now" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await fillCheckout(page, email);
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByRole("heading", { name: "Your order is placed." })).toBeVisible();

  await page.goto("/account/orders");
  await expect(page.getByRole("cell", { name: /AC\d+/ }).first()).toBeVisible();
  await page.goto("/account/addresses");
  await expect(page.getByText("House 12, Road 7A, Dhanmondi")).toBeVisible();
});

test("customer: design request with reference image and bridal appointment", async ({ page }) => {
  await page.goto("/design-your-elegance");
  await page.getByRole("button", { name: "Benarasi silk" }).click();
  await page.getByRole("button", { name: "Emerald" }).click();
  await page.getByRole("tab", { name: "pallu" }).click();
  await page.getByLabel("Budget from (৳)").fill("40000");
  await page.getByLabel("Budget up to (৳)").fill("70000");
  await page.getByLabel(/Reference images/).setInputFiles({ name: "ref.png", mimeType: "image/png", buffer: PNG });
  await page.getByLabel("Your name").fill("Tahmina Akter");
  await page.getByLabel("Mobile", { exact: true }).fill("01811223344");
  await page.getByLabel("Email", { exact: true }).fill(`bride-${uid}@example.com`);
  await page.getByRole("button", { name: "Send my design to the atelier" }).click();
  await expect(page.getByRole("heading", { name: "Your design is with our atelier." })).toBeVisible();

  await page.goto("/bridal#consultation");
  const form = page.locator("#consultation form");
  await form.getByLabel("Preferred date").fill(new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));
  await form.getByLabel("Your name").fill("Tahmina Akter");
  await form.getByLabel("Mobile", { exact: true }).fill("01811223344");
  await form.getByLabel("Email", { exact: true }).fill(`bride-${uid}@example.com`);
  await form.getByRole("button", { name: "Request appointment" }).click();
  await expect(page.getByText("a stylist will confirm your appointment")).toBeVisible();
});

test("admin: dashboard, order lifecycle, invoice, design request and appointment", async ({ page }) => {
  await login(page, ADMIN.email, ADMIN.password);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/admin/orders?status=pending");
  await page.locator("tbody a").first().click();
  for (const [status, extra] of [["Confirmed", null], ["Shipped", "SF-12345"], ["Delivered", null]] as const) {
    await page.getByLabel(/^New status/).selectOption({ label: status });
    if (extra) { await page.getByLabel("Courier").fill("Steadfast"); await page.getByLabel("Tracking no.").fill(extra); }
    await page.getByRole("button", { name: "Update order" }).click();
    await expect(page.getByText("Order updated.")).toBeVisible();
    await page.reload();
  }
  await expect(page.getByText("This order is closed.").or(page.getByLabel(/^New status/))).toBeVisible();
  await expect(page.locator("span", { hasText: /^paid$/ }).first()).toBeVisible(); // COD delivered → paid
  await page.getByRole("link", { name: "Invoice / print" }).click();
  await expect(page.getByRole("heading", { name: "Invoice" }).or(page.getByText("Invoice", { exact: true }))).toBeVisible();

  await page.goto("/admin/requests");
  await page.locator("tbody a").first().click();
  await expect(page.getByAltText("Reference")).toBeVisible();
  await page.getByLabel(/^Status/).selectOption("quoted");
  await page.getByLabel("Quotation (৳)").fill("58000");
  await page.getByLabel("Message to client").fill("We'd love to weave this for you. Quotation attached.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved and customer notified.")).toBeVisible();

  await page.goto("/admin/appointments");
  await expect(page.getByText("Tahmina Akter").first()).toBeVisible();
});

test("admin: create product, add colour with stock, upload image, publish", async ({ page }) => {
  await login(page, ADMIN.email, ADMIN.password);
  await page.goto("/admin/products/new");
  await page.getByLabel("Name", { exact: true }).fill(`Test Saree ${uid}`);
  await page.getByLabel("URL slug").fill(`test-saree-${uid}`);
  await page.getByLabel("SKU base").fill(`AC-TST-${uid}`);
  await page.getByLabel(/^Category/).selectOption({ label: "Organza Saree" });
  await page.getByLabel("Price (৳)").fill("15500");
  await page.getByLabel("Fabric", { exact: true }).fill("Silk organza");
  await page.getByRole("button", { name: "Create product" }).click();
  await expect(page.getByText("Product created.")).toBeVisible();

  await page.getByText("Add a colour variant").click();
  await page.getByLabel("Colour name").fill("Pearl");
  await page.getByLabel("SKU", { exact: true }).last().fill(`AC-TST-${uid}-PRL`);
  await page.getByLabel("Opening stock").fill("3");
  await page.getByRole("button", { name: "Add variant" }).click();
  await expect(page.getByText("Variant saved.")).toBeVisible();

  await page.getByLabel(/Images \(JPG/).setInputFiles({ name: "drape.png", mimeType: "image/png", buffer: PNG });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByText("1 image(s) uploaded.")).toBeVisible();

  await page.getByLabel(/^Status/).first().selectOption("active");
  await page.getByRole("button", { name: "Save product" }).click();
  await expect(page.getByText("Product saved.")).toBeVisible();
  await page.goto(`/product/test-saree-${uid}`);
  await expect(page.getByRole("heading", { name: `Test Saree ${uid}` }).first()).toBeVisible();
  await expect(page.getByText(/^In stock · dispatched/)).toBeVisible();
});

test("security: customer cannot reach admin; forged payment callback doesn't mark paid", async ({ page, request }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/account\/login/);
  const r = await request.post("/api/payments/sslcommerz/success", { form: { tran_id: "AC10001-deadbeef", val_id: "forged" }, maxRedirects: 0 });
  expect([303, 307]).toContain(r.status());
  expect(r.headers()["location"]).toContain("payment=invalid");
});

test("password reset via emailed link", async ({ page }) => {
  test.skip(!process.env.E2E_SERVER_LOG || !existsSync(process.env.E2E_SERVER_LOG), "needs server log to read the dev email");
  const email = `reset-${Date.now()}@example.com`;
  await page.goto("/account/register");
  await page.getByLabel("Full name").fill("Reset Tester");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Original2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "My account" })).toBeVisible();
  await page.context().clearCookies();
  await page.goto("/account/forgot-password");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/we've sent a reset link/)).toBeVisible();
  await page.waitForTimeout(500);
  const log = readFileSync(process.env.E2E_SERVER_LOG!, "utf8");
  const link = [...log.matchAll(/\/account\/reset-password\?token=([\w-]+)/g)].at(-1)![0];
  await page.goto(link);
  await page.getByLabel("New password").fill("NewElegance2027");
  await page.getByLabel("Confirm password").fill("NewElegance2027");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page.getByText("Your password has been updated.")).toBeVisible();
});

test("mobile: menu navigation and bag @mobile", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Shop all" }).click();
  await expect(page.getByRole("heading", { name: "All Sarees" })).toBeVisible();
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("dialog", { name: "Filters" }).getByRole("button", { name: "Dhakai Jamdani" }).click();
  await expect(page).toHaveURL(/category=dhakai-jamdani/);
  await page.getByRole("dialog", { name: "Filters" }).getByRole("button", { name: "Show results" }).click();
  await page.locator("article").first().getByRole("button", { name: /^Add · / }).click();
  await expect(page.getByRole("dialog", { name: "Shopping bag" })).toBeVisible();
});
