export const RILEY_FL_OPTIN_SOURCE = "puroclean.bluepipedigital.com/riley-alert-florida";

export const RILEY_FL_OPTIN_WEBHOOK_DEFAULT =
  "https://bluepipedigital.app.n8n.cloud/webhook/riley-alert-florida-opt-in";

// Must change whenever the displayed consent wording changes.
export const FORM_VERSION = "fl-optin-2026-12-29";

export const CONSENT_TEXT_WORDING =
  "I agree to receive automated Riley Alert texts from BluePipe Digital at the mobile numbers above, and I have permission from each person listed. Message frequency varies. Message and data rates may apply. Reply STOP to opt out.";

export const CONSENT_CONTACT_RULES_WORDING =
  "I will call property owners manually, never auto-text or robocall them, never call a number marked Do Not Call, and follow Florida solicitation rules.";

export const COVERAGE_NOTICE =
  "Riley Alert relies on public safety radio sources that are not available in every area and can change without notice. We will confirm your coverage before alerts begin. Riley Alert does not capture every incident.";

export const CONFIRMATION_MESSAGE = "Thanks. We'll confirm your coverage and start date by email.";

export const NOT_SAVED_MESSAGE = "Your entry was not saved. Please try again.";

export const FLORIDA_RILEY_LOCATIONS = [
  "PuroClean Certified Restoration Specialists (Zephyrhills, FL)",
  "PuroClean Disaster Response (Gulf Breeze, FL)",
  "PuroClean Emergency Restoration Services (St. Augustine, FL)",
  "PuroClean Emergency Restoration Specialists (Plant City, FL)",
  "PuroClean Emergency Services (Jacksonville, FL)",
  "PuroClean of Aventura (Aventura, FL)",
  "PuroClean of Bradenton (Bradenton, FL)",
  "PuroClean of Carrollwood (Tampa, FL)",
  "PuroClean of Coral Gables (Miami, FL)",
  "PuroClean of Davie (Davie, FL)",
  "PuroClean of Deerfield Beach (Deerfield Beach, FL)",
  "PuroClean of Downtown Miami (Miami, FL)",
  "PuroClean of Downtown St. Petersburg (St. Petersburg, FL)",
  "PuroClean of East Orlando (Orlando, FL)",
  "PuroClean of Ft. Lauderdale South (Hollywood, FL)",
  "PuroClean of Hallandale Beach (Miramar, FL)",
  "PuroClean of Jacksonville Southbank (Jacksonville, FL)",
  "PuroClean of Lake Mary (Longwood, FL)",
  "PuroClean of Lakewood Ranch & Siesta Key (Sarasota, FL)",
  "PuroClean of Longwood (Longwood, FL)",
  "PuroClean of Marco Island (Naples, FL)",
  "PuroClean of Meadow Woods (Orlando, FL)",
  "PuroClean of Melbourne (Melbourne, FL)",
  "PuroClean of Miami Lakes (Hialeah, FL)",
  "PuroClean of Naples (Naples, FL)",
  "PuroClean of New Port Richey (New Port Richey, FL)",
  "PuroClean of Ormond Beach (Ormond Beach, FL)",
  "PuroClean of Plantation (Plantation, FL)",
  "PuroClean of Pompano Beach (Pompano Beach, FL)",
  "PuroClean of Santa Rosa Beach (Miramar Beach, FL)",
  "PuroClean of South Apopka (Altamonte Springs, FL)",
  "PuroClean of Stuart (Stuart, FL)",
  "PuroClean of Venice (Port Charlotte, FL)",
  "PuroClean of Wellington (Wellington, FL)",
  "PuroClean of Winter Garden (Winter Garden, FL)",
  "PuroClean Property Paramedics (Margate, FL)",
  "PuroClean Restoration Cleaning (Jacksonville, FL)",
] as const;

export type FloridaRileyLocation = (typeof FLORIDA_RILEY_LOCATIONS)[number];

export const ALERT_TYPE_VALUES = ["fire_smoke", "water"] as const;
export type AlertType = (typeof ALERT_TYPE_VALUES)[number];

export const ALERT_HOURS_TIMEZONES = ["America/New_York", "America/Chicago"] as const;
export type AlertHoursTimezone = (typeof ALERT_HOURS_TIMEZONES)[number];

export type AlertHoursMode = "24/7" | "set_hours";

export type ExtraContactInput = {
  name: string;
  role: string;
  mobile: string;
  email: string;
};

export type RileyAlertFloridaFormState = {
  locations: string[];
  ownerName: string;
  ownerEmail: string;
  ownerMobile: string;
  extraContacts: ExtraContactInput[];
  citiesServed: string;
  zipCodesServed: string;
  alertHoursMode: AlertHoursMode | "";
  startTime: string;
  endTime: string;
  alertHoursTimezone: AlertHoursTimezone | "";
  alertHoursNotes: string;
  alertTypes: AlertType[];
  biohazardAlerts: boolean;
  consentText: boolean;
  consentContactRules: boolean;
  website: string;
};

export type RileyAlertFloridaPayload = {
  locations: string[];
  owner_name: string;
  owner_email: string;
  owner_mobile: string;
  cities_served: string;
  zip_codes_served: string;
  alert_hours?: "24/7";
  alert_hours_start?: string;
  alert_hours_end?: string;
  alert_types: AlertType[];
  biohazard_alerts: boolean;
  text_consent: boolean;
  contact_rules: boolean;
  text_consent_wording: string;
  contact_rules_wording: string;
  contact1_name?: string;
  contact1_role?: string;
  contact1_mobile?: string;
  contact1_email?: string;
  contact2_name?: string;
  contact2_role?: string;
  contact2_mobile?: string;
  contact2_email?: string;
  form_version: typeof FORM_VERSION;
  website: string;
};

export type ReceiverFieldError = {
  field: string;
  message: string;
};

export type SubmitResult =
  | { status: "saved" }
  | { status: "invalid"; errors: ReceiverFieldError[] }
  | { status: "not_saved" };

export type FieldErrors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOCATION_SET = new Set<string>(FLORIDA_RILEY_LOCATIONS);
const ZIP_PATTERN = /^\d{5}$/;

export const RECEIVER_FIELD_TO_FORM_FIELD: Record<string, string> = {
  locations: "locations",
  owner_name: "ownerName",
  owner_email: "ownerEmail",
  owner_mobile: "ownerMobile",
  cities_served: "citiesServed",
  zip_codes_served: "zipCodesServed",
  alert_hours: "alertHoursMode",
  alert_hours_start: "startTime",
  alert_hours_end: "endTime",
  alert_types: "alertTypes",
  biohazard_alerts: "biohazardAlerts",
  text_consent: "consentText",
  contact_rules: "consentContactRules",
  text_consent_wording: "consentText",
  contact_rules_wording: "consentContactRules",
  contact1_name: "extraContacts.0.name",
  contact1_role: "extraContacts.0.role",
  contact1_mobile: "extraContacts.0.mobile",
  contact1_email: "extraContacts.0.email",
  contact2_name: "extraContacts.1.name",
  contact2_role: "extraContacts.1.role",
  contact2_mobile: "extraContacts.1.mobile",
  contact2_email: "extraContacts.1.email",
  website: "website",
  form: "form",
};

export function getRileyFlOptinWebhookUrl(): string {
  const fromEnv = (import.meta.env.VITE_RILEY_FL_OPTIN_WEBHOOK_URL as string | undefined)?.trim();
  return fromEnv || RILEY_FL_OPTIN_WEBHOOK_DEFAULT;
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function normalizeUsPhoneDigits(value: string): string | null {
  let digits = digitsOnly(value);
  if (digits.length === 11 && digits.startsWith("1")) {
    digits = digits.slice(1);
  }
  if (digits.length !== 10) return null;
  return digits;
}

export function formatUsPhone(value: string): string {
  const digits = digitsOnly(value).slice(0, 11);
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits.slice(0, 10);
  if (national.length === 0) return "";
  if (national.length < 4) return `(${national}`;
  if (national.length < 7) return `(${national.slice(0, 3)}) ${national.slice(3)}`;
  return `(${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6)}`;
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function splitCommaList(value: string): string[] {
  return value
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function normalizeCommaList(value: string): string {
  return splitCommaList(value).join(", ");
}

export function parseZipCodes(value: string): string[] {
  return splitCommaList(value.replace(/\s+/g, ","));
}

export function extraContactWasAdded(contact: ExtraContactInput | undefined): boolean {
  return Boolean(contact);
}

export function emptyFormState(): RileyAlertFloridaFormState {
  return {
    locations: [],
    ownerName: "",
    ownerEmail: "",
    ownerMobile: "",
    extraContacts: [],
    citiesServed: "",
    zipCodesServed: "",
    alertHoursMode: "",
    startTime: "",
    endTime: "",
    alertHoursTimezone: "",
    alertHoursNotes: "",
    alertTypes: [],
    biohazardAlerts: false,
    consentText: false,
    consentContactRules: false,
    website: "",
  };
}

export function validateRileyAlertFloridaForm(form: RileyAlertFloridaFormState): FieldErrors {
  const errors: FieldErrors = {};

  if (form.locations.length === 0) {
    errors.locations = "Select at least one PuroClean location.";
  } else if (form.locations.some((location) => !LOCATION_SET.has(location))) {
    errors.locations = "Select locations from the Florida office list.";
  }

  if (!form.ownerName.trim()) {
    errors.ownerName = "Enter the owner name.";
  }

  if (!form.ownerEmail.trim()) {
    errors.ownerEmail = "Enter the owner email.";
  } else if (!isValidEmail(form.ownerEmail)) {
    errors.ownerEmail = "Enter a valid email address.";
  }

  if (!form.ownerMobile.trim()) {
    errors.ownerMobile = "Enter a mobile number for text alerts.";
  } else if (!normalizeUsPhoneDigits(form.ownerMobile)) {
    errors.ownerMobile = "Enter a valid 10-digit US mobile number.";
  }

  form.extraContacts.forEach((contact, index) => {
    if (!contact.name.trim()) {
      errors[`extraContacts.${index}.name`] = "Enter a name for this extra contact.";
    }
    if (!contact.mobile.trim()) {
      errors[`extraContacts.${index}.mobile`] = "Enter a mobile number for this extra contact.";
    } else if (!normalizeUsPhoneDigits(contact.mobile)) {
      errors[`extraContacts.${index}.mobile`] = "Enter a valid 10-digit US mobile number.";
    }
    if (contact.email.trim() && !isValidEmail(contact.email)) {
      errors[`extraContacts.${index}.email`] = "Enter a valid email address.";
    }
  });

  if (!splitCommaList(form.citiesServed).length) {
    errors.citiesServed = "List the cities you serve.";
  }

  const zips = parseZipCodes(form.zipCodesServed);
  if (!zips.length || zips.some((zip) => !ZIP_PATTERN.test(zip))) {
    errors.zipCodesServed = "List the 5-digit ZIP codes you serve.";
  }

  if (form.alertHoursMode !== "24/7" && form.alertHoursMode !== "set_hours") {
    errors.alertHoursMode = "Choose alert hours.";
  }

  if (form.alertHoursMode === "set_hours") {
    if (!form.startTime) errors.startTime = "Enter a start time.";
    if (!form.endTime) errors.endTime = "Enter an end time.";
    if (form.alertHoursTimezone !== "America/New_York" && form.alertHoursTimezone !== "America/Chicago") {
      errors.alertHoursTimezone = "Choose Eastern or Central time.";
    }
  }

  if (form.alertTypes.length === 0 && !form.biohazardAlerts) {
    errors.alertTypes = "Select at least one alert type.";
  }

  if (!form.consentText) {
    errors.consentText = "Text consent is required.";
  }
  if (!form.consentContactRules) {
    errors.consentContactRules = "Contact rules consent is required.";
  }

  return errors;
}

function assignContactFields(
  payload: RileyAlertFloridaPayload,
  index: 1 | 2,
  contact: ExtraContactInput,
): void {
  const digits = normalizeUsPhoneDigits(contact.mobile) ?? "";
  if (index === 1) {
    payload.contact1_name = contact.name.trim();
    payload.contact1_role = contact.role.trim();
    payload.contact1_mobile = digits;
    payload.contact1_email = contact.email.trim();
    return;
  }
  payload.contact2_name = contact.name.trim();
  payload.contact2_role = contact.role.trim();
  payload.contact2_mobile = digits;
  payload.contact2_email = contact.email.trim();
}

export function buildRileyAlertFloridaPayload(form: RileyAlertFloridaFormState): RileyAlertFloridaPayload {
  const ownerDigits = normalizeUsPhoneDigits(form.ownerMobile);
  if (!ownerDigits) {
    throw new Error("Owner mobile must be a valid 10-digit US number.");
  }
  if (form.alertHoursMode !== "24/7" && form.alertHoursMode !== "set_hours") {
    throw new Error("Alert hours mode is required.");
  }

  const payload: RileyAlertFloridaPayload = {
    locations: [...form.locations],
    owner_name: form.ownerName.trim(),
    owner_email: form.ownerEmail.trim(),
    owner_mobile: ownerDigits,
    cities_served: normalizeCommaList(form.citiesServed),
    zip_codes_served: parseZipCodes(form.zipCodesServed).join(", "),
    alert_types: ALERT_TYPE_VALUES.filter((type) => form.alertTypes.includes(type)),
    biohazard_alerts: form.biohazardAlerts,
    text_consent: form.consentText === true,
    contact_rules: form.consentContactRules === true,
    text_consent_wording: CONSENT_TEXT_WORDING,
    contact_rules_wording: CONSENT_CONTACT_RULES_WORDING,
    form_version: FORM_VERSION,
    website: form.website,
  };

  if (form.alertHoursMode === "24/7") {
    payload.alert_hours = "24/7";
  } else {
    payload.alert_hours_start = form.startTime;
    payload.alert_hours_end = form.endTime;
  }

  if (form.extraContacts[0]) assignContactFields(payload, 1, form.extraContacts[0]);
  if (form.extraContacts[1]) assignContactFields(payload, 2, form.extraContacts[1]);

  return payload;
}

export function mapReceiverErrors(errors: ReceiverFieldError[]): FieldErrors {
  const mapped: FieldErrors = {};
  errors.forEach((error) => {
    const key = RECEIVER_FIELD_TO_FORM_FIELD[error.field] ?? error.field;
    if (!mapped[key]) mapped[key] = error.message;
  });
  return mapped;
}

export async function submitRileyAlertFloridaOptin(
  payload: RileyAlertFloridaPayload,
  webhookUrl: string = getRileyFlOptinWebhookUrl(),
): Promise<SubmitResult> {
  let response: Response;
  try {
    response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    return { status: "not_saved" };
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (response.status === 200 && body && typeof body === "object" && (body as { ok?: unknown }).ok === true) {
    return { status: "saved" };
  }

  if (response.status === 400 && body && typeof body === "object") {
    const errors = (body as { errors?: unknown }).errors;
    if (Array.isArray(errors)) {
      return {
        status: "invalid",
        errors: errors
          .filter((item): item is ReceiverFieldError => Boolean(item && typeof item === "object" && "field" in item && "message" in item))
          .map((item) => ({ field: String(item.field), message: String(item.message) })),
      };
    }
  }

  return { status: "not_saved" };
}
