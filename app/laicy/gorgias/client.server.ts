// Gorgias REST API for the account's default business hours:
// GET/PUT https://{domain}.gorgias.com/api/account/settings, Basic auth (email:API key).
import type { ScheduleEntry } from "./hours";

export type BusinessHoursSetting = {
  id?: number;
  type?: string;
  data?: { business_hours?: ScheduleEntry[]; timezone?: string };
};

export class GorgiasError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function gorgiasConfig() {
  const { GORGIAS_DOMAIN, GORGIAS_EMAIL, GORGIAS_API_KEY } = process.env;
  if (!GORGIAS_DOMAIN || !GORGIAS_EMAIL || !GORGIAS_API_KEY) return null;
  return { domain: GORGIAS_DOMAIN, email: GORGIAS_EMAIL, apiKey: GORGIAS_API_KEY };
}

export function createGorgiasClient({ domain, email, apiKey }: { domain: string; email: string; apiKey: string }) {
  // Accepts "mystore", "mystore.gorgias.com" or a full URL.
  const origin = /^https?:\/\//.test(domain)
    ? domain.replace(/\/+$/, "")
    : `https://${domain.includes(".") ? domain : `${domain}.gorgias.com`}`;
  const auth = `Basic ${Buffer.from(`${email}:${apiKey}`).toString("base64")}`;

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${origin}/api${path}`, {
      method,
      headers: { Authorization: auth, Accept: "application/json", "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data: any;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      const detail = data?.error?.msg || data?.message || text;
      throw new GorgiasError(`Gorgias ${method} ${path} failed (${res.status}): ${detail}`, 502);
    }
    return data as T;
  }

  return {
    async getBusinessHours(): Promise<BusinessHoursSetting | null> {
      const res = await request<any>("GET", "/account/settings?type=business-hours");
      const list: BusinessHoursSetting[] = Array.isArray(res) ? res : res?.data || [];
      return list.find((s) => s.type === "business-hours") || null;
    },
    saveBusinessHours(existing: BusinessHoursSetting | null, data: BusinessHoursSetting["data"]) {
      const body = { type: "business-hours", data };
      return existing?.id
        ? request<BusinessHoursSetting>("PUT", `/account/settings/${existing.id}`, body)
        : request<BusinessHoursSetting>("POST", "/account/settings", body);
    },
  };
}
