import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useActionData, useLoaderData, useNavigation, useSearchParams, Form } from "@remix-run/react";
import { Banner, BlockStack, Button, Card, Layout, Page, Select, Text, TextField } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { LAICY_FORBIDDEN, authenticateLaicy } from "../laicy/access.server";
import { REASON_REQUIRED_MESSAGE, assistantLabel, reasonRequired } from "../laicy/labels";
import { logLaicyChange } from "../laicy/changeLog.server";
import { VapiError, createVapiClient, vapiConfig, type Assistant, type PhoneNumber } from "../laicy/vapi.server";
import GorgiasSection from "../laicy/gorgias/GorgiasSection"; // Gorgias phone control (optional)

type LoaderData = {
  error?: string;
  locked: boolean;
  phoneNumbers: PhoneNumber[];
  phone: PhoneNumber | null;
  assistants: Assistant[];
};

const empty = { locked: false, phoneNumbers: [], phone: null, assistants: [] };

export const loader = async ({ request }: LoaderFunctionArgs): Promise<LoaderData> => {
  const { allowed } = await authenticateLaicy(request);
  if (!allowed) return { ...empty, error: LAICY_FORBIDDEN };
  const config = vapiConfig();
  if (!config) return { ...empty, error: "VAPI_API_KEY is not set on the server." };

  try {
    const vapi = createVapiClient(config);
    const locked = Boolean(config.phoneNumberId);
    const phoneNumbers = config.phoneNumberId
      ? [await vapi.getPhoneNumber(config.phoneNumberId)]
      : await vapi.listPhoneNumbers();
    const requested = new URL(request.url).searchParams.get("phone");
    const phone =
      phoneNumbers.length === 1
        ? phoneNumbers[0]
        : phoneNumbers.find((p) => p.id === requested) || null;
    const assistants = phone ? await vapi.listAssistants() : [];
    return { locked, phoneNumbers, phone, assistants };
  } catch (err) {
    if (err instanceof VapiError) return { ...empty, error: err.message };
    throw err;
  }
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { allowed, session, staff } = await authenticateLaicy(request);
  if (!allowed) return { error: LAICY_FORBIDDEN };
  const config = vapiConfig();
  if (!config) return { error: "VAPI_API_KEY is not set on the server." };

  const form = await request.formData();
  const phoneNumberId = String(form.get("phoneNumberId") || "");
  const assistantId = String(form.get("assistantId") || "");
  const reason = String(form.get("reason") || "").trim();
  if (!phoneNumberId || !assistantId) return { error: "Choose an assistant first." };
  if (config.phoneNumberId && phoneNumberId !== config.phoneNumberId) {
    return { error: "This app is locked to a single phone number." };
  }

  try {
    const vapi = createVapiClient(config);
    const assistants = await vapi.listAssistants();
    const assistant = assistants.find((a) => a.id === assistantId);
    if (!assistant) return { error: "Unknown assistant for this organization." };
    if (reasonRequired(assistant.name) && !reason) return { reasonError: REASON_REQUIRED_MESSAGE };

    const before = await vapi.getPhoneNumber(phoneNumberId);
    await vapi.setPhoneNumberAssistant(phoneNumberId, assistantId);
    const notice = `Switched to ${assistantLabel(assistant.name)}.`;

    try {
      await logLaicyChange({
        shop: session.shop,
        phoneNumberId,
        fromAssistantId: before.assistantId,
        fromAssistantName: assistants.find((a) => a.id === before.assistantId)?.name ?? null,
        toAssistantId: assistant.id,
        toAssistantName: assistant.name,
        reason: reason || null,
        ...staff,
      });
    } catch (err) {
      // The switch already happened in Vapi; say so rather than hide the logging failure.
      console.error("Laicy change log write failed", err);
      return { notice, warning: "The switch worked, but it could not be saved to the change log." };
    }
    return { notice };
  } catch (err) {
    if (err instanceof VapiError) return { error: err.message };
    throw err;
  }
};

const phoneLabel = (p: PhoneNumber) => [p.name, p.number].filter(Boolean).join(" · ") || p.id;

export default function LaicySwitcher() {
  const { error, locked, phoneNumbers, phone, assistants } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const navigation = useNavigation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState("");
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const saving = navigation.state === "submitting";

  // Clear the dropdown after a successful switch (the loader re-runs and refreshes "current").
  useEffect(() => {
    if (result && "notice" in result) {
      setSelectedId("");
      setReason("");
    }
    if (result && "reasonError" in result) setReasonError(result.reasonError);
  }, [result]);

  const current = assistants.find((a) => a.id === phone?.assistantId) || null;
  const others = assistants.filter((a) => a.id !== phone?.assistantId);
  const selected = assistants.find((a) => a.id === selectedId);
  const needsReason = reasonRequired(selected?.name);

  return (
    <Page>
      <TitleBar title="Laicy switcher" />
      <Layout>
        <Layout.Section>
          <BlockStack gap="500">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">
                  Laicy switcher
                </Text>

                {error && <Banner tone="critical">{error}</Banner>}

                {!locked && phoneNumbers.length > 1 && (
                  <Select
                    label="Phone number"
                    placeholder="Choose a phone number…"
                    options={phoneNumbers.map((p) => ({ label: phoneLabel(p), value: p.id }))}
                    value={searchParams.get("phone") || ""}
                    onChange={(value) => setSearchParams({ phone: value })}
                  />
                )}

                {!error && phoneNumbers.length === 0 && (
                  <Text as="p">No phone numbers found in this Vapi organization.</Text>
                )}

                {phone && (
                  <>
                    <BlockStack gap="100">
                      <Text as="p" tone="subdued">
                        {phoneLabel(phone)}
                      </Text>
                      <Text as="p">
                        Current assistant:{" "}
                        <Text as="span" fontWeight="bold">
                          {current
                            ? assistantLabel(current.name)
                            : phone.assistantId
                              ? `Unknown (${phone.assistantId})`
                              : "None assigned"}
                        </Text>
                      </Text>
                    </BlockStack>

                    <Form
                      method="post"
                      onSubmit={(event) => {
                        if (needsReason && !reason.trim()) {
                          event.preventDefault();
                          setReasonError(REASON_REQUIRED_MESSAGE);
                        }
                      }}
                    >
                      <BlockStack gap="300">
                        <input type="hidden" name="phoneNumberId" value={phone.id} />
                        <input type="hidden" name="assistantId" value={selectedId} />
                        <Select
                          label="Switch to"
                          placeholder="Choose an assistant…"
                          options={others.map((a) => ({ label: assistantLabel(a.name), value: a.id }))}
                          value={selectedId}
                          onChange={setSelectedId}
                          disabled={saving}
                        />
                        <TextField
                          label="Reason"
                          name="reason"
                          value={reason}
                          onChange={(value) => {
                            setReason(value);
                            if (value.trim()) setReasonError("");
                          }}
                          multiline={3}
                          autoComplete="off"
                          disabled={saving}
                          error={reasonError || undefined}
                          helpText={
                            selected && !needsReason ? "Optional when switching back to normal hours." : undefined
                          }
                        />
                        <Button submit variant="primary" disabled={!selectedId} loading={saving}>
                          Submit
                        </Button>
                      </BlockStack>
                    </Form>
                  </>
                )}

                {result && "notice" in result && <Banner tone="success">{result.notice}</Banner>}
                {result && "warning" in result && <Banner tone="warning">{result.warning}</Banner>}
                {result && "error" in result && <Banner tone="critical">{result.error}</Banner>}
              </BlockStack>
            </Card>

            <GorgiasSection /> {/* Gorgias phone control (optional) */}
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
