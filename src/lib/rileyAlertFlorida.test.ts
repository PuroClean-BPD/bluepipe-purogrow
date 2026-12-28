import { describe, expect, it } from "vitest";
import {
  ALERT_TYPE_VALUES,
  CONFIRMATION_MESSAGE,
  CONSENT_CONTACT_RULES_WORDING,
  CONSENT_TEXT_WORDING,
  COVERAGE_NOTICE,
  FLORIDA_RILEY_LOCATIONS,
  RILEY_FL_OPTIN_SOURCE,
  RILEY_FL_OPTIN_WEBHOOK_PLACEHOLDER,
  buildRileyAlertFloridaPayload,
  emptyFormState,
  formatUsPhone,
  getRileyFlOptinWebhookUrl,
  normalizeUsPhoneDigits,
  toE164,
  validateRileyAlertFloridaForm,
  type RileyAlertFloridaFormState,
} from "./rileyAlertFlorida";

function validForm(overrides: Partial<RileyAlertFloridaFormState> = {}): RileyAlertFloridaFormState {
  return {
    ...emptyFormState(),
    locations: ["PuroClean of Davie (Davie, FL)", "PuroClean of Naples (Naples, FL)"],
    ownerName: "Jane Example",
    ownerEmail: "test@example.com",
    ownerMobile: "(555) 010-1234",
    citiesAndZips: "Davie 33314, Naples 34102",
    alertHoursMode: "24/7",
    alertTypes: ["fire_and_smoke", "water"],
    consentText: true,
    consentContactRules: true,
    ...overrides,
  };
}

describe("Florida Riley Alert location list", () => {
  it("contains exactly 37 unique offices sorted alphabetically", () => {
    expect(FLORIDA_RILEY_LOCATIONS).toHaveLength(37);
    expect(new Set(FLORIDA_RILEY_LOCATIONS).size).toBe(37);
    expect([...FLORIDA_RILEY_LOCATIONS]).toEqual([...FLORIDA_RILEY_LOCATIONS].sort((a, b) => a.localeCompare(b)));
  });
});

describe("US phone helpers", () => {
  it("formats and normalizes a 10-digit number", () => {
    expect(formatUsPhone("5550101234")).toBe("(555) 010-1234");
    expect(normalizeUsPhoneDigits("(555) 010-1234")).toBe("5550101234");
    expect(normalizeUsPhoneDigits("5550101234")).toBe("5550101234");
    expect(toE164("5550101234")).toBe("+15550101234");
  });

  it("accepts a leading country code 1", () => {
    expect(normalizeUsPhoneDigits("1-555-010-1234")).toBe("5550101234");
  });

  it("rejects incomplete numbers", () => {
    expect(normalizeUsPhoneDigits("555-010")).toBeNull();
  });
});

describe("form validation", () => {
  it("requires locations, owner fields, hours, alert types, and both consents", () => {
    const errors = validateRileyAlertFloridaForm(emptyFormState());
    expect(errors.locations).toBeTruthy();
    expect(errors.ownerName).toBeTruthy();
    expect(errors.ownerEmail).toBeTruthy();
    expect(errors.ownerMobile).toBeTruthy();
    expect(errors.citiesAndZips).toBeTruthy();
    expect(errors.alertHoursMode).toBeTruthy();
    expect(errors.alertTypes).toBeTruthy();
    expect(errors.consentText).toBeTruthy();
    expect(errors.consentContactRules).toBeTruthy();
  });

  it("requires set-hours details when that mode is selected", () => {
    const errors = validateRileyAlertFloridaForm(validForm({ alertHoursMode: "set_hours" }));
    expect(errors.startTime).toBeTruthy();
    expect(errors.endTime).toBeTruthy();
    expect(errors.alertHoursTimezone).toBeTruthy();
  });

  it("validates extra contact phone and email only when entered", () => {
    const errors = validateRileyAlertFloridaForm(
      validForm({
        extraContacts: [{ name: "Alex Example", role: "Office manager", mobile: "123", email: "not-an-email" }],
      }),
    );
    expect(errors["extraContacts.0.mobile"]).toBeTruthy();
    expect(errors["extraContacts.0.email"]).toBeTruthy();
  });

  it("accepts a complete valid form", () => {
    expect(validateRileyAlertFloridaForm(validForm())).toEqual({});
  });
});

describe("webhook payload", () => {
  it("builds the Florida opt-in JSON with normalized phones and verbatim consent", () => {
    const now = new Date("2026-12-28T20:15:30.000Z");
    const payload = buildRileyAlertFloridaPayload(
      validForm({
        extraContacts: [
          { name: "Alex Example", role: "Office manager", mobile: "5550109876", email: "alex@example.com" },
        ],
        alertTypes: ["biohazard", "water"],
      }),
      now,
      "America/New_York",
    );

    expect(payload.submitted_at_utc).toBe("2026-12-28T20:15:30.000Z");
    expect(payload.submitter_timezone).toBe("America/New_York");
    expect(payload.locations).toEqual(["PuroClean of Davie (Davie, FL)", "PuroClean of Naples (Naples, FL)"]);
    expect(payload.owner_name).toBe("Jane Example");
    expect(payload.owner_email).toBe("test@example.com");
    expect(payload.owner_mobile).toBe("(555) 010-1234");
    expect(payload.owner_mobile_e164).toBe("+15550101234");
    expect(payload.extra_contacts).toEqual([
      {
        name: "Alex Example",
        role: "Office manager",
        mobile: "(555) 010-9876",
        mobile_e164: "+15550109876",
        email: "alex@example.com",
      },
    ]);
    expect(payload.alert_hours_mode).toBe("24/7");
    expect(payload.alert_hours_details).toBeNull();
    expect(payload.alert_types).toEqual(["water", "biohazard"]);
    expect(payload.consent_text_accepted).toBe(true);
    expect(payload.consent_text_wording).toBe(CONSENT_TEXT_WORDING);
    expect(payload.consent_contact_rules_accepted).toBe(true);
    expect(payload.consent_contact_rules_wording).toBe(CONSENT_CONTACT_RULES_WORDING);
    expect(payload.source).toBe(RILEY_FL_OPTIN_SOURCE);
  });

  it("includes set-hours details when that mode is selected", () => {
    const payload = buildRileyAlertFloridaPayload(
      validForm({
        alertHoursMode: "set_hours",
        startTime: "08:00",
        endTime: "18:00",
        alertHoursTimezone: "America/Chicago",
        alertHoursNotes: "Weekdays",
      }),
    );
    expect(payload.alert_hours_details).toEqual({
      start_time: "08:00",
      end_time: "18:00",
      timezone: "America/Chicago",
      notes: "Weekdays",
    });
  });
});

describe("copy and webhook defaults", () => {
  it("keeps the required verbatim strings", () => {
    expect(COVERAGE_NOTICE).toBe(
      "Riley Alert relies on public safety radio sources that are not available in every area and can change without notice. We will confirm your coverage before alerts begin. Riley Alert does not capture every incident.",
    );
    expect(CONFIRMATION_MESSAGE).toBe("Thanks. We'll confirm your coverage and start date by email.");
    expect(ALERT_TYPE_VALUES).toEqual(["fire_and_smoke", "water", "biohazard"]);
  });

  it("falls back to the placeholder webhook URL", () => {
    expect(getRileyFlOptinWebhookUrl()).toBe(RILEY_FL_OPTIN_WEBHOOK_PLACEHOLDER);
  });
});
