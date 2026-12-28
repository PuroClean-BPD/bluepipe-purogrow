export const RILEY_FL_OPTIN_SOURCE = "puroclean.bluepipedigital.com/riley-alert-florida";

export const RILEY_FL_OPTIN_WEBHOOK_PLACEHOLDER =
  "https://placeholder.n8n.bluepipedigital.com/webhook/riley-alert-florida-optin";

export const CONSENT_TEXT_WORDING =
  "I agree to receive automated Riley Alert texts from BluePipe Digital at the mobile numbers above, and I have permission from each person listed. Message frequency varies. Message and data rates may apply. Reply STOP to opt out.";

export const CONSENT_CONTACT_RULES_WORDING =
  "I will call property owners manually, never auto-text or robocall them, never call a number marked Do Not Call, and follow Florida solicitation rules.";

export const COVERAGE_NOTICE =
  "Riley Alert relies on public safety radio sources that are not available in every area and can change without notice. We will confirm your coverage before alerts begin. Riley Alert does not capture every incident.";

export const CONFIRMATION_MESSAGE = "Thanks. We'll confirm your coverage and start date by email.";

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

export const ALERT_TYPE_VALUES = ["fire_and_smoke", "water", "biohazard"] as const;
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
  citiesAndZips: string;
  alertHoursMode: AlertHoursMode | "";
  startTime: string;
  endTime: string;
  alertHoursTimezone: AlertHoursTimezone | "";
  alertHoursNotes: string;
  alertTypes: AlertType[];
  consentText: boolean;
  consentContactRules: boolean;
};

export type ExtraContactPayload = {
  name: string;
  role: string;
  mobile: string;
  mobile_e164: string;
  email: string;
};

export type AlertHoursDetails = {
  start_time: string;
  end_time: string;
  timezone: AlertHoursTimezone;
  notes: string;
};

export type RileyAlertFloridaPayload = {
  submitted_at_utc: string;
  submitted_at_local: string;
  submitter_timezone: string;
  locations: string[];
  owner_name: string;
  owner_email: string;
  owner_mobile: string;
  owner_mobile_e164: string;
  extra_contacts: ExtraContactPayload[];
  cities_and_zips: string;
  alert_hours_mode: AlertHoursMode;
  alert_hours_details: AlertHoursDetails | null;
  alert_types: AlertType[];
  consent_text_accepted: true;
  consent_text_wording: string;
  consent_contact_rules_accepted: true;
  consent_contact_rules_wording: string;
  source: typeof RILEY_FL_OPTIN_SOURCE;
};

export type FieldErrors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOCATION_SET = new Set<string>(FLORIDA_RILEY_LOCATIONS);

export function getRileyFlOptinWebhookUrl(): string {
  const fromEnv = (import.meta.env.VITE_RILEY_FL_OPTIN_WEBHOOK_URL as string | undefined)?.trim();
  return fromEnv || RILEY_FL_OPTIN_WEBHOOK_PLACEHOLDER;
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

export function toE164(digits10: string): string {
  return `+1${digits10}`;
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function extraContactHasAnyValue(contact: ExtraContactInput): boolean {
  return Boolean(contact.name.trim() || contact.role.trim() || contact.mobile.trim() || contact.email.trim());
}

export function formatLocalTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

export function emptyFormState(): RileyAlertFloridaFormState {
  return {
    locations: [],
    ownerName: "",
    ownerEmail: "",
    ownerMobile: "",
    extraContacts: [],
    citiesAndZips: "",
    alertHoursMode: "",
    startTime: "",
    endTime: "",
    alertHoursTimezone: "",
    alertHoursNotes: "",
    alertTypes: [],
    consentText: false,
    consentContactRules: false,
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
    if (!extraContactHasAnyValue(contact)) return;
    if (!contact.name.trim()) {
      errors[`extraContacts.${index}.name`] = "Enter a name for this extra contact.";
    }
    if (contact.mobile.trim() && !normalizeUsPhoneDigits(contact.mobile)) {
      errors[`extraContacts.${index}.mobile`] = "Enter a valid 10-digit US mobile number.";
    }
    if (contact.email.trim() && !isValidEmail(contact.email)) {
      errors[`extraContacts.${index}.email`] = "Enter a valid email address.";
    }
  });

  if (!form.citiesAndZips.trim()) {
    errors.citiesAndZips = "Enter the cities and ZIP codes served.";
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

  if (form.alertTypes.length === 0) {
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

function payloadExtraContacts(contacts: ExtraContactInput[]): ExtraContactPayload[] {
  return contacts.filter(extraContactHasAnyValue).slice(0, 2).map((contact) => {
    const digits = contact.mobile.trim() ? normalizeUsPhoneDigits(contact.mobile) : null;
    return {
      name: contact.name.trim(),
      role: contact.role.trim(),
      mobile: digits ? formatUsPhone(digits) : "",
      mobile_e164: digits ? toE164(digits) : "",
      email: contact.email.trim(),
    };
  });
}

export function buildRileyAlertFloridaPayload(
  form: RileyAlertFloridaFormState,
  now: Date = new Date(),
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): RileyAlertFloridaPayload {
  const ownerDigits = normalizeUsPhoneDigits(form.ownerMobile);
  if (!ownerDigits) {
    throw new Error("Owner mobile must be a valid 10-digit US number.");
  }
  if (form.alertHoursMode !== "24/7" && form.alertHoursMode !== "set_hours") {
    throw new Error("Alert hours mode is required.");
  }
  if (!form.consentText || !form.consentContactRules) {
    throw new Error("Both consent checkboxes must be accepted.");
  }

  const alertHoursDetails: AlertHoursDetails | null =
    form.alertHoursMode === "set_hours"
      ? {
          start_time: form.startTime,
          end_time: form.endTime,
          timezone: form.alertHoursTimezone as AlertHoursTimezone,
          notes: form.alertHoursNotes.trim(),
        }
      : null;

  return {
    submitted_at_utc: now.toISOString(),
    submitted_at_local: formatLocalTimestamp(now),
    submitter_timezone: timeZone,
    locations: [...form.locations],
    owner_name: form.ownerName.trim(),
    owner_email: form.ownerEmail.trim(),
    owner_mobile: formatUsPhone(ownerDigits),
    owner_mobile_e164: toE164(ownerDigits),
    extra_contacts: payloadExtraContacts(form.extraContacts),
    cities_and_zips: form.citiesAndZips.trim(),
    alert_hours_mode: form.alertHoursMode,
    alert_hours_details: alertHoursDetails,
    alert_types: ALERT_TYPE_VALUES.filter((type) => form.alertTypes.includes(type)),
    consent_text_accepted: true,
    consent_text_wording: CONSENT_TEXT_WORDING,
    consent_contact_rules_accepted: true,
    consent_contact_rules_wording: CONSENT_CONTACT_RULES_WORDING,
    source: RILEY_FL_OPTIN_SOURCE,
  };
}

export async function submitRileyAlertFloridaOptin(
  payload: RileyAlertFloridaPayload,
  webhookUrl: string = getRileyFlOptinWebhookUrl(),
): Promise<void> {
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Webhook responded with ${response.status}`);
  }
}
