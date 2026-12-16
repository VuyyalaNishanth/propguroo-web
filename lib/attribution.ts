/** First-party attribution cookie: UTM tags + channel partner code, kept 30 days (architecture doc, step 1). */
export const ATTR_COOKIE = "pg_attr";
export const ATTR_MAX_AGE = 60 * 60 * 24 * 30;
export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

export interface Attribution {
  utm?: Partial<Record<(typeof UTM_KEYS)[number], string>>;
  cp?: string;
  firstSeen?: string;
}

export function parseAttribution(raw?: string): Attribution {
  if (!raw) return {};
  try {
    const v = JSON.parse(decodeURIComponent(raw));
    return typeof v === "object" && v ? v : {};
  } catch {
    return {};
  }
}
