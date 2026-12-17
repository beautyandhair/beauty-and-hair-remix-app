// Vapi REST API, server-side only so the private key never reaches the browser.

export class VapiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export type Assistant = { id: string; name: string };
export type PhoneNumber = { id: string; number: string | null; name: string | null; assistantId: string | null };

type RawPhone = { id: string; number?: string; sipUri?: string; name?: string; assistantId?: string };

export const summarizePhone = (p: RawPhone): PhoneNumber => ({
  id: p.id,
  number: p.number || p.sipUri || null,
  name: p.name || null,
  assistantId: p.assistantId || null,
});

export function vapiConfig() {
  const apiKey = process.env.VAPI_API_KEY;
  if (!apiKey) return null;
  return {
    apiKey,
    phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID || null,
    baseUrl: process.env.VAPI_BASE_URL || "https://api.vapi.ai",
  };
}

export function createVapiClient({ apiKey, baseUrl }: { apiKey: string; baseUrl: string }) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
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
      const detail = Array.isArray(data?.message) ? data.message.join("; ") : data?.message || text;
      throw new VapiError(`Vapi ${method} ${path} failed (${res.status}): ${detail}`, 502);
    }
    return data as T;
  }

  return {
    async listAssistants(): Promise<Assistant[]> {
      const list = await request<{ id: string; name?: string }[]>("GET", "/assistant?limit=1000");
      return list
        .map((a) => ({ id: a.id, name: a.name || "(unnamed assistant)" }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    listPhoneNumbers: async () =>
      (await request<RawPhone[]>("GET", "/phone-number?limit=1000")).map(summarizePhone),
    getPhoneNumber: async (id: string) =>
      summarizePhone(await request<RawPhone>("GET", `/phone-number/${encodeURIComponent(id)}`)),
    // Only send assistantId: Vapi rejects read-only fields such as `provider`.
    setPhoneNumberAssistant: async (id: string, assistantId: string) =>
      summarizePhone(
        await request<RawPhone>("PATCH", `/phone-number/${encodeURIComponent(id)}`, { assistantId }),
      ),
  };
}
