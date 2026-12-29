import { describe, expect, it, vi, afterEach } from "vitest";
import {
  ALERT_TYPE_VALUES,
  CONFIRMATION_MESSAGE,
  CONSENT_CONTACT_RULES_WORDING,
  CONSENT_TEXT_WORDING,
  COVERAGE_NOTICE,
  FLORIDA_RILEY_LOCATIONS,
  FORM_VERSION,
  RILEY_FL_OPTIN_WEBHOOK_DEFAULT,
  buildRileyAlertFloridaPayload,
  emptyFormState,
  formatUsPhone,
  getRileyFlOptinWebhookUrl,
  mapReceiverErrors,
  normalizeUsPhoneDigits,
  submitRileyAlertFloridaOptin,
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
    citiesServed: "Davie, Naples",
    zipCodesServed: "33314, 34102",
    alertHoursMode: "24/7",
    alertTypes: ["fire_smoke", "water"],
    consentText: true,
    consentContactRules: true,
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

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
  });

  it("accepts a leading country code 1", () => {
    expect(normalizeUsPhoneDigits("1-555-010-1234")).toBe("5550101234");
  });

  it("rejects incomplete numbers", () => {
    expect(normalizeUsPhoneDigits("555-010")).toBeNull();
  });
});

describe("form validation", () => {
  it("requires locations, owner fields, cities, ZIPs, hours, alert types, and both consents", () => {
    const errors = validateRileyAlertFloridaForm(emptyFormState());
    expect(errors.locations).toBeTruthy();
    expect(errors.ownerName).toBeTruthy();
    expect(errors.ownerEmail).toBeTruthy();
    expect(errors.ownerMobile).toBeTruthy();
    expect(errors.citiesServed).toBeTruthy();
    expect(errors.zipCodesServed).toBeTruthy();
    expect(errors.alertHoursMode).toBeTruthy();
    expect(errors.alertTypes).toBeTruthy();
    expect(errors.consentText).toBeTruthy();
    expect(errors.consentContactRules).toBeTruthy();
  });

  it("rejects ZIP codes that are not 5 digits", () => {
    const errors = validateRileyAlertFloridaForm(validForm({ zipCodesServed: "3331, 34102" }));
    expect(errors.zipCodesServed).toBeTruthy();
  });

  it("requires set-hours details when that mode is selected", () => {
    const errors = validateRileyAlertFloridaForm(validForm({ alertHoursMode: "set_hours" }));
    expect(errors.startTime).toBeTruthy();
    expect(errors.endTime).toBeTruthy();
    expect(errors.alertHoursTimezone).toBeTruthy();
  });

  it("requires name and mobile when an extra contact is added", () => {
    const errors = validateRileyAlertFloridaForm(
      validForm({
        extraContacts: [{ name: "", role: "Office manager", mobile: "", email: "not-an-email" }],
      }),
    );
    expect(errors["extraContacts.0.name"]).toBeTruthy();
    expect(errors["extraContacts.0.mobile"]).toBeTruthy();
    expect(errors["extraContacts.0.email"]).toBeTruthy();
  });

  it("allows biohazard alone", () => {
    expect(validateRileyAlertFloridaForm(validForm({ alertTypes: [], biohazardAlerts: true }))).toEqual({});
  });

  it("accepts a complete valid form", () => {
    expect(validateRileyAlertFloridaForm(validForm())).toEqual({});
  });
});

describe("webhook payload", () => {
  it("builds the receiver JSON with 10-digit phones, split service area, and flattened contacts", () => {
    const payload = buildRileyAlertFloridaPayload(
      validForm({
        extraContacts: [
          { name: "Alex Example", role: "Office manager", mobile: "(555) 010-9876", email: "alex@example.com" },
        ],
        alertTypes: ["water"],
        biohazardAlerts: true,
      }),
    );

    expect(payload.locations).toEqual(["PuroClean of Davie (Davie, FL)", "PuroClean of Naples (Naples, FL)"]);
    expect(payload.owner_name).toBe("Jane Example");
    expect(payload.owner_email).toBe("test@example.com");
    expect(payload.owner_mobile).toBe("5550101234");
    expect(payload.cities_served).toBe("Davie, Naples");
    expect(payload.zip_codes_served).toBe("33314, 34102");
    expect(payload.alert_hours).toBe("24/7");
    expect(payload.alert_hours_start).toBeUndefined();
    expect(payload.alert_types).toEqual(["water"]);
    expect(payload.biohazard_alerts).toBe(true);
    expect(payload.contact1_name).toBe("Alex Example");
    expect(payload.contact1_role).toBe("Office manager");
    expect(payload.contact1_mobile).toBe("5550109876");
    expect(payload.contact1_email).toBe("alex@example.com");
    expect(payload.contact2_name).toBeUndefined();
    expect(payload.text_consent).toBe(true);
    expect(payload.contact_rules).toBe(true);
    expect(payload.text_consent_wording).toBe(CONSENT_TEXT_WORDING);
    expect(payload.contact_rules_wording).toBe(CONSENT_CONTACT_RULES_WORDING);
    expect(payload.form_version).toBe(FORM_VERSION);
    expect(payload.website).toBe("");
    expect(payload).not.toHaveProperty("extra_contacts");
    expect(payload).not.toHaveProperty("owner_mobile_e164");
  });

  it("sends start and end times for set hours", () => {
    const payload = buildRileyAlertFloridaPayload(
      validForm({
        alertHoursMode: "set_hours",
        startTime: "08:00",
        endTime: "18:00",
        alertHoursTimezone: "America/Chicago",
        alertHoursNotes: "Weekdays",
      }),
    );
    expect(payload.alert_hours).toBeUndefined();
    expect(payload.alert_hours_start).toBe("08:00");
    expect(payload.alert_hours_end).toBe("18:00");
  });
});

describe("receiver responses", () => {
  it("maps 400 field errors onto form inputs", () => {
    expect(
      mapReceiverErrors([
        { field: "owner_mobile", message: "Enter a valid 10-digit US mobile number." },
        { field: "zip_codes_served", message: "List the 5-digit ZIP codes you serve." },
      ]),
    ).toEqual({
      ownerMobile: "Enter a valid 10-digit US mobile number.",
      zipCodesServed: "List the 5-digit ZIP codes you serve.",
    });
  });

  it("treats HTTP 200 with ok true as saved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true }),
      }),
    );
    await expect(submitRileyAlertFloridaOptin(buildRileyAlertFloridaPayload(validForm()))).resolves.toEqual({ status: "saved" });
  });

  it("returns field errors on HTTP 400", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 400,
        json: async () => ({ ok: false, errors: [{ field: "owner_email", message: "Enter a valid email address." }] }),
      }),
    );
    await expect(submitRileyAlertFloridaOptin(buildRileyAlertFloridaPayload(validForm()))).resolves.toEqual({
      status: "invalid",
      errors: [{ field: "owner_email", message: "Enter a valid email address." }],
    });
  });

  it("returns not_saved on HTTP 500 or network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 500,
        json: async () => ({ ok: false }),
      }),
    );
    await expect(submitRileyAlertFloridaOptin(buildRileyAlertFloridaPayload(validForm()))).resolves.toEqual({ status: "not_saved" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    await expect(submitRileyAlertFloridaOptin(buildRileyAlertFloridaPayload(validForm()))).resolves.toEqual({ status: "not_saved" });
  });
});

describe("copy and webhook defaults", () => {
  it("keeps the required verbatim strings", () => {
    expect(COVERAGE_NOTICE).toBe(
      "Riley Alert relies on public safety radio sources that are not available in every area and can change without notice. We will confirm your coverage before alerts begin. Riley Alert does not capture every incident.",
    );
    expect(CONFIRMATION_MESSAGE).toBe("Thanks. We'll confirm your coverage and start date by email.");
    expect(ALERT_TYPE_VALUES).toEqual(["fire_smoke", "water"]);
    expect(FORM_VERSION).toBe("fl-optin-2026-12-29");
  });

  it("defaults to the live n8n webhook URL", () => {
    expect(getRileyFlOptinWebhookUrl()).toBe(RILEY_FL_OPTIN_WEBHOOK_DEFAULT);
    expect(RILEY_FL_OPTIN_WEBHOOK_DEFAULT).toBe("https://bluepipedigital.app.n8n.cloud/webhook/riley-alert-florida-opt-in");
  });
});
