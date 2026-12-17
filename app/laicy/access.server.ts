import { authenticate } from "../shopify.server";

// The Vapi/Gorgias keys belong to one business, so only allow-listed shops may use them.
export function isLaicyShop(shop: string) {
  const allowed = (process.env.LAICY_ALLOWED_SHOPS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(shop.toLowerCase());
}

export const LAICY_FORBIDDEN =
  "This store isn't allowed to use the Laicy switcher. Add its myshopify domain to LAICY_ALLOWED_SHOPS.";

export async function authenticateLaicy(request: Request) {
  const { session } = await authenticate.admin(request);
  return { session, allowed: isLaicyShop(session.shop) };
}
