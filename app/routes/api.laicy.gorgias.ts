// Gorgias phone system control: resource route used by app/laicy/gorgias/GorgiasSection.tsx.
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { LAICY_FORBIDDEN, authenticateLaicy } from "../laicy/access.server";
import { GorgiasError, createGorgiasClient, gorgiasConfig } from "../laicy/gorgias/client.server";
import {
  AFTER_HOURS_ERROR,
  CLOSED_HOURS,
  DEFAULT_HOURS,
  TIMEZONE,
  buildSchedule,
  isWithinDefaultHours,
} from "../laicy/gorgias/hours";
import { describe } from "../laicy/gorgias/status.server";

const fail = (error: string, status: number) => Response.json({ error }, { status });

function fromError(err: unknown) {
  if (err instanceof GorgiasError) return fail(err.message, err.status);
  console.error(err);
  return fail("Unexpected error talking to Gorgias", 500);
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { allowed } = await authenticateLaicy(request);
  if (!allowed) return fail(LAICY_FORBIDDEN, 403);
  const config = gorgiasConfig();
  if (!config) return Response.json({ enabled: false });
  try {
    return Response.json(describe(await createGorgiasClient(config).getBusinessHours()));
  } catch (err) {
    return fromError(err);
  }
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { allowed } = await authenticateLaicy(request);
  if (!allowed) return fail(LAICY_FORBIDDEN, 403);
  const config = gorgiasConfig();
  if (!config) return fail("Gorgias is not configured", 404);

  const form = await request.formData();
  const on = form.get("phones");
  if (on !== "on" && on !== "off") return fail('"phones" must be "on" or "off"', 400);
  // Checked before any Gorgias call, so nothing is read or changed after hours.
  if (on === "on" && !isWithinDefaultHours()) return fail(AFTER_HOURS_ERROR, 409);

  try {
    const gorgias = createGorgiasClient(config);
    const existing = await gorgias.getBusinessHours();
    const data = {
      business_hours: buildSchedule(existing?.data?.business_hours, on === "on" ? DEFAULT_HOURS : CLOSED_HOURS),
      timezone: TIMEZONE,
    };
    const saved = await gorgias.saveBusinessHours(existing, data);
    return Response.json(describe(saved?.data ? saved : { data }));
  } catch (err) {
    return fromError(err);
  }
};
