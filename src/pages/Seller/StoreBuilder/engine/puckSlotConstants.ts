export const SLOT_PROP_KEYS = ["children", "columnOne", "columnTwo", "columnThree"] as const;
export type SlotPropKey = (typeof SLOT_PROP_KEYS)[number];
