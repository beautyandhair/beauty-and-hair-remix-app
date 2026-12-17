# Laicy switcher (embedded page)

Admin page at `/app/laicy` ("Laicy switcher" in the app nav). Ported from the
standalone `vapi-assistant-switcher` Heroku app.

- **Vapi**: shows the phone number's current assistant, lets staff pick another and
  submit. Server code: `vapi.server.ts`, page: `app/routes/app.laicy.tsx`.
  A **Reason** is required for every switch except back to "Liacy" (normal hours).
  Every switch is logged to the `LaicyChangeLog` table (`changeLog.server.ts`): time,
  from/to assistant, reason, and the staff user ID (name and email only when the app
  uses online access tokens).
- **Gorgias phone system control** (optional): Phones On / Phones Off toggle that
  switches the Gorgias account's default business hours between 08:00–17:30 and
  08:00–08:01 America/Chicago. Code: `gorgias/` + `app/routes/api.laicy.gorgias.ts`.

## Access
Requests are authenticated with Shopify session tokens (`authenticate.admin`), and
only shops listed in `LAICY_ALLOWED_SHOPS` may use the page, because the Vapi and
Gorgias keys belong to Beauty & Hair. With the variable unset, nobody can use it.

## Environment variables (Heroku config vars)
| Variable | Purpose |
| --- | --- |
| `LAICY_ALLOWED_SHOPS` | Comma-separated myshopify domains allowed to use the page, e.g. `beautyandhair.myshopify.com`. |
| `VAPI_API_KEY` | Vapi private API key. |
| `VAPI_PHONE_NUMBER_ID` | Vapi phone number to manage. If unset, the page shows a phone-number picker. |
| `GORGIAS_DOMAIN` | Gorgias subdomain (`mystore`), host, or full URL. |
| `GORGIAS_EMAIL` / `GORGIAS_API_KEY` | Gorgias REST API credentials. The Gorgias card is hidden unless all three are set. |

## Removing
- Gorgias only: delete `app/laicy/gorgias/`, `app/routes/api.laicy.gorgias.ts`, and the
  two lines marked `Gorgias phone control (optional)` in `app/routes/app.laicy.tsx`.
- Everything: also delete `app/laicy/`, `app/routes/app.laicy.tsx` and the
  `Laicy switcher` link in `app/routes/app.tsx`.
