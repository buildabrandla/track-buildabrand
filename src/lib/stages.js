// Client-facing stages, and how each internal gate maps to them.
// This is the one place to change wording or the gate mapping.

export const STAGES = [
  { key: "planning", label: "Quote & Planning" },
  { key: "design", label: "Design" },
  { key: "proofing", label: "Proofing" },
  { key: "production", label: "Production" },
  { key: "shipping", label: "Shipping" },
  { key: "delivered", label: "Delivered" },
];

// Internal gate -> client stage. `note` is an optional line shown under the stage.
// Gates not listed here (On Standby, Discontinued) are hidden from clients.
export const GATE_TO_STAGE = {
  "1": { stage: "planning" },
  "1.5": { stage: "planning" },
  "2": { stage: "design" },
  "3": { stage: "proofing" },
  "4": { stage: "production" },
  "5": { stage: "shipping", note: "Ready to ship, awaiting final payment" },
  "6": { stage: "shipping" },
  "7": { stage: "delivered" },
  "8": { stage: "delivered" },
  closed: { stage: "delivered" },
};

// Closed projects stay visible this many days after they were closed,
// then drop off the client's page. Projects with no closed date are hidden.
export const SHOW_CLOSED_FOR_DAYS = 60;

export function stageIndex(key) {
  return STAGES.findIndex((s) => s.key === key);
}
