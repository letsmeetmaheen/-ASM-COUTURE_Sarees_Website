# Payments

## Methods
| Shown to customer | How it works |
|---|---|
| **Cash on Delivery** | Order placed as `unpaid`. Marked `paid` automatically when an admin sets the order to *Delivered*, or manually via "Record cash received". |
| **bKash · Nagad · Rocket · Card** | One SSLCommerz checkout. The customer picks the wallet/card on SSLCommerz's hosted page. Hidden automatically until SSLCommerz credentials are set. |

## SSLCommerz setup
1. Sandbox: register at https://developer.sslcommerz.com/registration/ → you receive a sandbox Store ID and Store Password.
2. Set `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_SANDBOX=true`, and `NEXT_PUBLIC_SITE_URL` (must be publicly reachable for the IPN — use your Vercel preview URL or a tunnel when testing locally).
3. In the merchant panel set the **IPN URL** to `https://YOUR_DOMAIN/api/payments/sslcommerz/ipn`.
4. Go live: apply for a live merchant account, then switch credentials and `SSLCOMMERZ_SANDBOX=false`.

The app sends `success_url`, `fail_url`, `cancel_url` and `ipn_url` with every session, all pointing to `/api/payments/sslcommerz/*`.

## How a payment is verified (never trust the browser)
1. Checkout creates the order and a `payments` row with a unique `tran_id` (`AC10023-1f2e3d4c`), reserving stock.
2. Customer pays on SSLCommerz.
3. SSLCommerz calls the **IPN** and redirects the browser to **success**. Both handlers do the same thing: call the **Validation API** with `val_id`.
4. The payment is marked `paid` only if the validation response has `status` VALID/VALIDATED **and** `tran_id` matches **and** `amount` equals our stored amount to the paisa **and** currency is BDT. It is idempotent (row-locked), so IPN + redirect can't double-process.
5. `risk_level = 1` → not auto-confirmed; a note is added to the order for manual review.
6. Every step is logged in `payment_transactions` (visible under the order in admin → "Gateway log").
7. Fail/cancel → order cancelled, stock released. Unfinished payments expire after 90 minutes.

If a customer reports "money deducted but order not paid": open the order in admin, paste the `val_id` from the SSLCommerz merchant panel and click **Verify with SSLCommerz**.

## Refunds
Cancelling or returning a **paid** order creates a `refunds` record (`requested`). Send the money back via the SSLCommerz merchant panel (or bKash/Nagad business portal), then mark it **processed** on the order page — this sets the order and payment to `refunded`.

## Direct bKash / Nagad APIs (optional, later)
SSLCommerz already covers both wallets. Direct bKash Tokenized Checkout or Nagad merchant APIs can be added as additional providers in `src/server/payments/` following the same verify-then-mark-paid pattern; the `payments.provider` CHECK constraint will need the new value.
