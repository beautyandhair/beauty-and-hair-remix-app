// Gorgias phone system control card. Self-contained; see app/laicy/README.md to remove.
import { useEffect, useState } from "react";
import { useFetcher } from "@remix-run/react";
import { Banner, BlockStack, Button, ButtonGroup, Card, Text } from "@shopify/polaris";
import { AFTER_HOURS_ERROR, isWithinDefaultHours, type ScheduleEntry } from "./hours";

type Status = { enabled: true; phonesOn: boolean; businessHours: ScheduleEntry[]; timezone: string };
type Data = Status | { enabled: false } | { error: string };

const ENDPOINT = "/api/laicy/gorgias";
const hoursLabel = (h: ScheduleEntry[]) =>
  h.map((e) => `${e.from_time}–${e.to_time} (days ${e.days})`).join(", ") || "none";

export default function GorgiasSection() {
  const status = useFetcher<Data>();
  const update = useFetcher<Data>();
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (status.state === "idle" && !status.data) status.load(ENDPOINT);
  }, [status]);

  // The latest successful update wins over the initial load.
  const latest = update.data && "enabled" in update.data ? update.data : status.data;
  if (latest && "enabled" in latest && !latest.enabled) return null; // Gorgias not configured.

  const current = latest && "enabled" in latest ? latest : null;
  const error =
    localError ||
    (update.data && "error" in update.data ? update.data.error : "") ||
    (status.data && "error" in status.data ? status.data.error : "");
  const saving = update.state !== "idle";

  function setPhones(on: boolean) {
    setLocalError("");
    if (on && !isWithinDefaultHours()) {
      setLocalError(AFTER_HOURS_ERROR);
      return;
    }
    update.submit({ phones: on ? "on" : "off" }, { method: "post", action: ENDPOINT });
  }

  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingMd">
          Gorgias phone system control
        </Text>
        {!current && !error && <Text as="p" tone="subdued">Loading…</Text>}
        {current && (
          <>
            <ButtonGroup variant="segmented">
              <Button pressed={current.phonesOn} disabled={saving} onClick={() => !current.phonesOn && setPhones(true)}>
                Phones On
              </Button>
              <Button pressed={!current.phonesOn} disabled={saving} onClick={() => current.phonesOn && setPhones(false)}>
                Phones Off
              </Button>
            </ButtonGroup>
            <Text as="p" tone="subdued">
              Gorgias business hours: {hoursLabel(current.businessHours)} {current.timezone}
            </Text>
          </>
        )}
        {error && <Banner tone="critical">{error}</Banner>}
      </BlockStack>
    </Card>
  );
}
