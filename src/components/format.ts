export type Tone = "" | "good" | "warn" | "bad";

const STATUS: Record<string, { label: string; tone: Tone }> = {
  at_risk: { label: "At risk", tone: "warn" },
  recovery_pending: { label: "Recovery to review", tone: "warn" },
  recovery_approved: { label: "Recovery approved", tone: "good" },
  delivered: { label: "Delivered", tone: "" },
  in_transit: { label: "In transit", tone: "" },
};

export const shipmentStatus = (status: string) => STATUS[status] || { label: status, tone: "" as Tone };

export const usd = (value: number) => `USD ${value.toLocaleString("en-US")}`;

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "2026-12-23" becomes "23 December 2026". */
export const longDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));

export const dubaiTime = (value: string) =>
  `${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" }).format(new Date(value))}, Dubai time`;

/** "a, b and c" */
export const joined = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
