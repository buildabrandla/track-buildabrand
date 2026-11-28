// Monday.com board settings. These are IDs only (no project data), so they are
// safe to keep in the repo.

export const BOARD_ID = "18402399422"; // [Packaging]: Master Order Pipeline

export const COLUMNS = {
  client: "dropdown_mm13kwz8", // Client (dropdown)
  targetDelivery: "timerange_mm13bqdt", // Target Delivery Date (timeline)
  stageEntered: "date_mm5exx0r", // Stage Entered (Actual), used for closed projects
};

// Board group ID -> gate key used in stages.mjs.
// If a group is renamed or re-created, the build falls back to reading
// "Gate N" from the group title.
export const GROUP_TO_GATE = {
  group_mm13v7p4: "1",
  group_mm137ny5: "1.5",
  topics: "2",
  group_mm13m8mm: "3",
  group_mm13m7rs: "4",
  group_mm13jnjg: "5",
  group_mm1cevj1: "6",
  group_mm13pfkq: "7",
  group_mm5gka89: "8",
  group_mm1c9421: "closed",
  group_mm541qt2: "standby",
  group_mm3atxnk: "discontinued",
};
