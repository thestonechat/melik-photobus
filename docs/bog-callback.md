# Bank of Georgia payment callback

Production URL, to enter in the kiosk under Admin → Payments → BOG QR, and as the order's `callback_url` if the kiosk sets one:

```
https://www.photoevents.ge/payments/bog/callback
```

Use exactly this URL, with `www` and no trailing slash: the bare domain redirects, and BOG's POST must not be redirected.

## What it does

The kiosk creates each order and checks its order ID, amount and status with BOG before unlocking capture. **This endpoint unlocks nothing.** It:

1. Reads the raw request body.
2. Verifies the `Callback-Signature` header: a base64 SHA256withRSA signature of exactly those bytes, checked with BOG's published public key (in `src/lib/bogCallback.ts`). This happens before the JSON is parsed. A missing or wrong signature gets `401`.
3. Keeps only order ID, external order ID, status, amounts, currency and event time. Card and payer details are dropped. It stores them once as `payments/bog/<order_id>/<status>-<hash>.json`.
4. Returns `200`.

## Responses

| Status | Body                                       | When                                                   |
| ------ | ------------------------------------------ | ------------------------------------------------------ |
| `200`  | `{ "ok": true, "duplicate": false }`       | Valid notification, stored                             |
| `200`  | `{ "ok": true, "duplicate": true }`        | The same notification again: nothing changes           |
| `401`  | `{ "error": "invalid_signature" }`         | Missing or invalid `Callback-Signature`                |
| `400`  | `{ "error": "invalid_request" }`           | Signed, but no `body.order_id` / `body.order_status.key` |
| `413`  | `{ "error": "payload_too_large" }`         | Body over 64 KiB                                       |
| `503`  | `{ "error": "storage_unavailable" }`       | Could not store it; BOG should retry                   |

## Duplicates

A notification counts as a duplicate when the order ID, status, transfer amount and refund amount all match one already stored. A new status for the same order, such as a later refund, is stored as its own record.

## Key rotation

If BOG publishes a new key, set `BOG_PUBLIC_KEY` in Vercel to the new PEM (`\n` escapes allowed) and redeploy. Never set it to anything else in production.
