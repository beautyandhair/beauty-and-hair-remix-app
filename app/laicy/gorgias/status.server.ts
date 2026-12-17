import type { BusinessHoursSetting } from "./client.server";
import { CLOSED_HOURS, DEFAULT_HOURS, TIMEZONE, isWithinDefaultHours, isWithinSchedule } from "./hours";

export type GorgiasStatus = {
  enabled: true;
  phonesOn: boolean;
  canSwitchOn: boolean;
  businessHours: NonNullable<NonNullable<BusinessHoursSetting["data"]>["business_hours"]>;
  timezone: string;
  defaultHours: typeof DEFAULT_HOURS;
  closedHours: typeof CLOSED_HOURS;
};

export function describe(setting: BusinessHoursSetting | null, date = new Date()): GorgiasStatus {
  const businessHours = setting?.data?.business_hours || [];
  const timezone = setting?.data?.timezone || TIMEZONE;
  return {
    enabled: true,
    phonesOn: isWithinSchedule(businessHours, timezone, date),
    canSwitchOn: isWithinDefaultHours(date),
    businessHours,
    timezone,
    defaultHours: DEFAULT_HOURS,
    closedHours: CLOSED_HOURS,
  };
}
