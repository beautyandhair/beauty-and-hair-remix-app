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

export type StaffMember = { staffUserId: bigint | null; staffName: string | null; staffEmail: string | null };

export async function authenticateLaicy(request: Request) {
  const { session, sessionToken } = await authenticate.admin(request);

  // The session token always names the staff user (sub). Name and email are only
  // available when the app uses online access tokens.
  const user = session.onlineAccessInfo?.associated_user;
  const sub = sessionToken?.sub;
  const staff: StaffMember = {
    staffUserId: sub && /^\d+$/.test(sub) ? BigInt(sub) : user?.id ? BigInt(user.id) : null,
    staffName: user ? [user.first_name, user.last_name].filter(Boolean).join(" ") || null : null,
    staffEmail: user?.email || null,
  };

  return { session, staff, allowed: isLaicyShop(session.shop) };
}
