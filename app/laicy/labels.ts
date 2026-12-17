// Display-only renames for assistant names as they come from Vapi.
const ASSISTANT_LABELS: Record<string, string> = { Liacy: "Laicy (Normal Hours)" };

export const assistantLabel = (name: string) => ASSISTANT_LABELS[name] || name;
