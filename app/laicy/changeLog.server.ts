import prisma from "../db.server";
import type { StaffMember } from "./access.server";

export type LaicyChange = StaffMember & {
  shop: string;
  phoneNumberId: string;
  fromAssistantId: string | null;
  fromAssistantName: string | null;
  toAssistantId: string;
  toAssistantName: string;
  reason: string | null;
};

// One row per assistant switch in the "LaicyChangeLog" table.
export function logLaicyChange(change: LaicyChange) {
  return prisma.laicyChangeLog.create({ data: change });
}
