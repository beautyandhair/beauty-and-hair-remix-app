// The normal-operations assistant, as named in Vapi. Switching to it needs no reason.
export const NORMAL_ASSISTANT_NAME = "Liacy";

// Display-only renames for assistant names as they come from Vapi.
const ASSISTANT_LABELS: Record<string, string> = { [NORMAL_ASSISTANT_NAME]: "Laicy (Normal Hours)" };

export const assistantLabel = (name: string) => ASSISTANT_LABELS[name] || name;

export const reasonRequired = (assistantName: string | undefined) =>
  Boolean(assistantName) && assistantName !== NORMAL_ASSISTANT_NAME;

export const REASON_REQUIRED_MESSAGE = "A reason is needed to switch to this assistant.";
