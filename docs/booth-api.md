# Booth upload API

How the photo booth hands photos to the website. Any language works: it is plain HTTP.

1. `POST /api/booth/sessions` to get a code, a QR code and one upload URL per photo.
2. `PUT` each photo straight to storage using its upload URL.
3. Show the QR code once every upload has succeeded.

Guests scan the QR code and land on `/p/<CODE>`, where the photos are already visible.

The booth uploads **one finished sheet per session**, whatever layout the guest picked (including the four-photo layout): send `files` with a single entry. (Up to 20 still works if that ever changes.)

A session's guest page and its stored photos **expire 30 days after the first upload** (see [Expiry](#expiry)). An admin can revoke a session sooner with `DELETE /api/booth/sessions/<CODE>` (see [Revoking a session](#revoking-a-session)).

Always call `https://www.photoevents.ge` (with `www`): the bare domain redirects, and a redirected `POST` loses its body.

Photos are stored in Vercel Blob at an unguessable path, and guests never see the storage URL. The guest page and the API hand out `https://www.photoevents.ge/api/photos/<CODE>/<n>` instead. That URL checks expiry and revocation on every request, so a session is exactly as private as its code and link, and only for 30 days.

## Authentication

`POST /api/booth/sessions` and `DELETE /api/booth/sessions/<CODE>` require:

```
Authorization: Bearer <BOOTH_API_KEY>
```

The key is a secret for the booth software. Do not put it in a web page, a QR code or a log. The endpoint sends no CORS headers, so it cannot be called from a browser page on another origin.

## 1. Create a session

List the photos you are about to upload, in the order guests should see them.

```sh
curl -X POST "https://www.photoevents.ge/api/booth/sessions" \
  -H "Authorization: Bearer $BOOTH_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "files": [{ "contentType": "image/jpeg" }] }'
```

Response, `201 Created`:

```json
{
  "code": "7K2M9QXD",
  "url": "https://www.photoevents.ge/p/7K2M9QXD",
  "qrSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" ...</svg>",
  "expiresAt": "2026-11-05T18:15:00.000Z",
  "photosExpireAt": "2026-12-05T18:00:00.000Z",
  "uploads": [
    {
      "method": "PUT",
      "url": "https://...",
      "headers": {
        "content-type": "image/jpeg",
        "x-vercel-blob-access": "public"
      }
    }
  ]
}
```

| Field       | Meaning                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| `code`      | 8 characters. Guests can also type it into the site's "Your pictures" section.                       |
| `url`       | The guest page. It is what the QR code contains.                                                     |
| `qrSvg`     | The QR code as an SVG string: white background, built-in quiet zone, scales to any size.             |
| `expiresAt` | When the upload URLs stop working (15 minutes). Guest access to the photos does not expire with it.  |
| `photosExpireAt` | About when the guest page and stored photos expire: 30 days from now. The exact time is 30 days after the first upload. |
| `uploads`   | One entry per file, in request order.                                                                |

## 2. Upload the photos

For each entry in `uploads`, send the raw image bytes (not multipart) using exactly the `method`, `url` and `headers` it gives you. Treat them as opaque: do not rebuild the URL or drop headers, because they can change without notice.

```sh
curl -X PUT "$UPLOAD_URL" \
  -H "content-type: image/jpeg" \
  -H "x-vercel-blob-access: public" \
  --data-binary @photo.jpg
```

Any `2xx` means the photo is stored. Do not depend on the response body.

Each upload URL works for one photo, at one path, up to 15 MiB. A changed URL is rejected with `403`. A stored photo cannot be replaced: a second `PUT` to the same URL returns `400`.

## 3. Show the QR code

Show `qrSvg`, ideally with `code` beside it, **only after every upload has returned `2xx`**. Showing it earlier sends guests to a page with missing photos.

If a guest scans within a moment of the last upload and sees "not found", the page tells them to refresh.

## Limits

| Limit                  | Value                                     |
| ---------------------- | ----------------------------------------- |
| Photos per session     | 1 to 20                                   |
| Content types          | `image/jpeg`, `image/png`, `image/webp`   |
| Size per photo         | 15 MiB (15,728,640 bytes)                 |
| Upload URL lifetime    | 15 minutes                                |
| Session request body   | 4,096 characters of JSON                  |

## Errors

`POST /api/booth/sessions` returns JSON such as `{ "error": "invalid_request" }`:

| Status | `error`               | Meaning                                            | Retry?               |
| ------ | --------------------- | -------------------------------------------------- | -------------------- |
| `400`  | `invalid_request`     | Not JSON, 0 or over 20 files, or a disallowed type | No, fix the request  |
| `401`  | `unauthorized`        | Missing or wrong key                               | No, check the key    |
| `413`  | `payload_too_large`   | Request body over the limit                        | No, fix the request  |
| `503`  | `storage_unavailable` | Storage could not be reached                       | Yes, with backoff    |

The `PUT` goes to the storage provider, not this site, and its error codes are not documented. Treat anything other than `2xx` as a failed upload.

## Retries

- **Creating a session:** on `503` or a network error, retry with backoff. Nothing has been stored, and each attempt gets a new code.
- **Uploading a photo:** on a network error or `5xx`, repeat the same `PUT` up to 3 times with backoff (1s, 2s, 4s) until `expiresAt`.
- **A retry that fails after a lost response:** if the first attempt reached storage but its response was lost, the retry is refused because photos cannot be overwritten. Before giving up, check what actually arrived:

  ```sh
  curl "https://www.photoevents.ge/api/photos/$CODE"
  ```

  This returns `{ "code": "...", "photos": ["/api/photos/<CODE>/1"], "expiresAt": "..." }`, `404` with an empty list while nothing has arrived (or after a revoke), or `410` with `"error": "expired"` once the session is over 30 days old. If `photos` has one entry per file, the session is complete.

- **Giving up:** if a session cannot be completed, or `expiresAt` has passed, discard it and start again with a new session, uploading every photo. Never show the QR code of an incomplete session.

## Expiry

Every booth session expires **30 days after its first photo was uploaded**. The cutoff is exact for everything a guest can reach:

| What                                         | After 30 days                    | After a revoke |
| -------------------------------------------- | -------------------------------- | -------------- |
| Guest page `/p/<CODE>`                        | "These photos have expired"      | "Not found"    |
| Image URL `/api/photos/<CODE>/<n>`            | `410 Gone`                       | `404`          |
| `GET /api/photos/<CODE>`                      | `410`, `"error": "expired"`      | `404`          |

- The image URL is never cached by the CDN or the browser (`Cache-Control: private, no-store`). Every request checks expiry and revocation, so **once a session expires or is revoked, no further request is served**. A copy the guest already saved, or an image already on an open screen, stays with them.
- The stored file is deleted when someone first asks for the expired session, or by the daily cleanup (03:00 UTC), whichever comes first.
- The raw storage URL is never given to guests and cannot be worked out from the code. Only the website admin panel shows it. It works until the file is deleted, and the Blob CDN may keep serving it for up to 60 seconds after that.
- Demo galleries (such as `DEMO1`) do not expire.

## Revoking a session

When an admin deletes a photo, revoke its session. This deletes the stored photos and takes the guest page down at once.

```sh
curl -X DELETE "https://www.photoevents.ge/api/booth/sessions/$CODE" \
  -H "Authorization: Bearer $BOOTH_API_KEY"
```

| Status | Body                                                      | Meaning                                                    | Retry?            |
| ------ | --------------------------------------------------------- | ---------------------------------------------------------- | ----------------- |
| `200`  | `{ "code": "...", "revoked": true, "deletedPhotos": 1 }` | Revoked                                                    | No                |
| `404`  | `{ "code": "...", "error": "not_found" }`                | Nothing stored under that code: already revoked or expired | No, treat as done |
| `401`  | `{ "error": "unauthorized" }`                            | Missing or wrong key                                       | No, check the key |
| `503`  | `{ "error": "storage_unavailable" }`                     | Storage could not be reached                               | Yes, with backoff |

A revoke removes the whole session. Since each session holds one sheet, that is the one photo. The guest page and the image URL stop serving it at once. Deleting a gallery in the website's own admin panel (`/admin/galleries`) does the same thing.
