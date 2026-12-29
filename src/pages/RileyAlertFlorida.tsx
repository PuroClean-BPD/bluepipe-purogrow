import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LocationMultiSelect from "@/components/riley/LocationMultiSelect";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  CONFIRMATION_MESSAGE,
  CONSENT_CONTACT_RULES_WORDING,
  CONSENT_TEXT_WORDING,
  COVERAGE_NOTICE,
  NOT_SAVED_MESSAGE,
  buildRileyAlertFloridaPayload,
  emptyFormState,
  formatUsPhone,
  mapReceiverErrors,
  submitRileyAlertFloridaOptin,
  validateRileyAlertFloridaForm,
  type AlertHoursTimezone,
  type AlertType,
  type ExtraContactInput,
  type FieldErrors,
  type RileyAlertFloridaFormState,
} from "@/lib/rileyAlertFlorida";

const emptyExtraContact = (): ExtraContactInput => ({ name: "", role: "", mobile: "", email: "" });

const checkboxClassName =
  "mt-0.5 h-5 w-5 rounded-[4px] border-muted-foreground/50 data-[state=checked]:border-primary";

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="mt-1.5 text-sm text-destructive">{message}</p> : null;

const scrollToFirstError = (nextErrors: FieldErrors) => {
  const firstKey = Object.keys(nextErrors)[0];
  if (!firstKey) return;
  const target =
    document.querySelector<HTMLElement>(`[data-field="${firstKey}"]`) ??
    document.querySelector<HTMLElement>(`[data-field="${firstKey.split(".")[0]}"]`);
  target?.scrollIntoView({ behavior: "smooth", block: "center" });
  const focusable = target?.querySelector<HTMLElement>("input, textarea, select, button");
  focusable?.focus();
};

const RileyAlertFlorida = () => {
  const [form, setForm] = useState<RileyAlertFloridaFormState>(emptyFormState);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const prior = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previousContent = prior?.content;
    const meta = prior ?? document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    if (!prior) document.head.append(meta);

    const previousTitle = document.title;
    document.title = "Riley Alert Florida Opt-In | BluePipe Digital";

    return () => {
      document.title = previousTitle;
      if (prior) prior.content = previousContent ?? "";
      else meta.remove();
    };
  }, []);

  const clearErrors = (...keys: string[]) => {
    setErrors((current) => {
      const next = { ...current };
      keys.forEach((key) => {
        delete next[key];
        Object.keys(next).forEach((errorKey) => {
          if (errorKey.startsWith(`${key}.`)) delete next[errorKey];
        });
      });
      return next;
    });
  };

  const update = <K extends keyof RileyAlertFloridaFormState>(key: K, value: RileyAlertFloridaFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    clearErrors(String(key));
  };

  const updateExtraContact = (index: number, patch: Partial<ExtraContactInput>) => {
    setForm((current) => ({
      ...current,
      extraContacts: current.extraContacts.map((contact, i) => (i === index ? { ...contact, ...patch } : contact)),
    }));
    clearErrors("extraContacts", `extraContacts.${index}.name`, `extraContacts.${index}.mobile`, `extraContacts.${index}.email`);
  };

  const toggleAlertType = (type: AlertType, checked: boolean) => {
    setForm((current) => ({
      ...current,
      alertTypes: checked ? [...current.alertTypes.filter((item) => item !== type), type] : current.alertTypes.filter((item) => item !== type),
    }));
    clearErrors("alertTypes");
  };

  const canAddContact = form.extraContacts.length < 2;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError("");
    const nextErrors = validateRileyAlertFloridaForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      scrollToFirstError(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildRileyAlertFloridaPayload(form);
      const result = await submitRileyAlertFloridaOptin(payload);
      if (result.status === "saved") {
        setSubmitted(true);
        return;
      }
      if (result.status === "invalid") {
        const mapped = mapReceiverErrors(result.errors);
        setErrors(mapped);
        if (mapped.form) setSubmitError(mapped.form);
        scrollToFirstError(mapped);
        return;
      }
      setSubmitError(NOT_SAVED_MESSAGE);
    } catch {
      setSubmitError(NOT_SAVED_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  };

  const hoursHint = useMemo(
    () => "Panhandle offices typically use Central time. Most other Florida offices use Eastern time.",
    [],
  );

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="page-header">
        <div className="container-main">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-3xl">
            <p className="section-label">Florida Pilot</p>
            <h1 className="font-bold mb-5" style={{ color: "hsl(var(--dark-surface-foreground))" }}>
              Riley Alert <span className="gradient-text">opt-in</span>
            </h1>
            <p className="section-description-dark">
              Request Riley Alert text notifications for your Florida PuroClean location. Share who should receive alerts, where you serve, and when you want to be notified.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="section-light py-16 lg:py-24">
        <div className="container-main">
          <div className="mx-auto max-w-3xl">
            {submitted ? (
              <motion.div
                className="card-elevated p-8 text-center"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <div className="icon-box mx-auto mb-5">
                  <CheckCircle2 size={22} className="text-primary" />
                </div>
                <p className="text-lg font-semibold text-foreground">{CONFIRMATION_MESSAGE}</p>
              </motion.div>
            ) : (
              <motion.form
                className="relative rounded-2xl bg-card border border-border/60 p-6 sm:p-8 space-y-8 shadow-[0_1px_3px_0_rgba(0,0,0,0.04),0_6px_16px_-6px_rgba(0,0,0,0.06)]"
                onSubmit={handleSubmit}
                noValidate
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-1">Florida Riley Alert request</h2>
                  <p className="text-sm text-muted-foreground">Required fields are marked with an asterisk.</p>
                </div>

                <div
                  aria-hidden="true"
                  className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
                >
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => update("website", e.target.value)}
                  />
                </div>

                <fieldset className="min-w-0 space-y-2" data-field="locations">
                  <legend className="form-label text-foreground">PuroClean location(s) *</legend>
                  <p className="text-sm text-muted-foreground mb-2">You can select more than one office.</p>
                  <LocationMultiSelect
                    selected={form.locations}
                    onChange={(locations) => update("locations", locations)}
                    error={errors.locations}
                  />
                  <FieldError message={errors.locations} />
                </fieldset>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div data-field="ownerName">
                    <label className="form-label text-foreground" htmlFor="owner-name">
                      Owner name *
                    </label>
                    <input
                      id="owner-name"
                      className="form-input"
                      autoComplete="name"
                      placeholder="Jane Example"
                      value={form.ownerName}
                      onChange={(e) => update("ownerName", e.target.value)}
                    />
                    <FieldError message={errors.ownerName} />
                  </div>
                  <div data-field="ownerEmail">
                    <label className="form-label text-foreground" htmlFor="owner-email">
                      Owner email *
                    </label>
                    <input
                      id="owner-email"
                      type="email"
                      className="form-input"
                      autoComplete="email"
                      placeholder="test@example.com"
                      value={form.ownerEmail}
                      onChange={(e) => update("ownerEmail", e.target.value)}
                    />
                    <FieldError message={errors.ownerEmail} />
                  </div>
                </div>

                <div data-field="ownerMobile">
                  <label className="form-label text-foreground" htmlFor="owner-mobile">
                    Mobile number for text alerts *
                  </label>
                  <input
                    id="owner-mobile"
                    type="tel"
                    className="form-input"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="(555) 010-1234"
                    value={form.ownerMobile}
                    onChange={(e) => update("ownerMobile", formatUsPhone(e.target.value))}
                  />
                  <FieldError message={errors.ownerMobile} />
                </div>

                <div className="space-y-4" data-field="extraContacts">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="form-label text-foreground mb-0">Extra alert contacts</p>
                      <p className="text-sm text-muted-foreground">Optional. Add up to two more people who should receive texts.</p>
                    </div>
                    {canAddContact && (
                      <Button
                        type="button"
                        variant="secondary-pill"
                        size="sm"
                        onClick={() => update("extraContacts", [...form.extraContacts, emptyExtraContact()])}
                      >
                        <Plus size={14} />
                        Add contact
                      </Button>
                    )}
                  </div>

                  {form.extraContacts.map((contact, index) => (
                    <div key={index} className="rounded-xl border border-border p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-foreground">Extra contact {index + 1}</p>
                        <button
                          type="button"
                          className="text-sm text-muted-foreground hover:text-destructive inline-flex items-center gap-1"
                          onClick={() => {
                            update(
                              "extraContacts",
                              form.extraContacts.filter((_, i) => i !== index),
                            );
                          }}
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div data-field={`extraContacts.${index}.name`}>
                          <label className="form-label text-foreground" htmlFor={`extra-name-${index}`}>
                            Name *
                          </label>
                          <input
                            id={`extra-name-${index}`}
                            className="form-input"
                            placeholder="Alex Example"
                            value={contact.name}
                            onChange={(e) => updateExtraContact(index, { name: e.target.value })}
                          />
                          <FieldError message={errors[`extraContacts.${index}.name`]} />
                        </div>
                        <div data-field={`extraContacts.${index}.role`}>
                          <label className="form-label text-foreground" htmlFor={`extra-role-${index}`}>
                            Role
                          </label>
                          <input
                            id={`extra-role-${index}`}
                            className="form-input"
                            placeholder="Office manager"
                            value={contact.role}
                            onChange={(e) => updateExtraContact(index, { role: e.target.value })}
                          />
                        </div>
                        <div data-field={`extraContacts.${index}.mobile`}>
                          <label className="form-label text-foreground" htmlFor={`extra-mobile-${index}`}>
                            Mobile *
                          </label>
                          <input
                            id={`extra-mobile-${index}`}
                            type="tel"
                            className="form-input"
                            inputMode="tel"
                            placeholder="(555) 010-9876"
                            value={contact.mobile}
                            onChange={(e) => updateExtraContact(index, { mobile: formatUsPhone(e.target.value) })}
                          />
                          <FieldError message={errors[`extraContacts.${index}.mobile`]} />
                        </div>
                        <div data-field={`extraContacts.${index}.email`}>
                          <label className="form-label text-foreground" htmlFor={`extra-email-${index}`}>
                            Email
                          </label>
                          <input
                            id={`extra-email-${index}`}
                            type="email"
                            className="form-input"
                            placeholder="alex@example.com"
                            value={contact.email}
                            onChange={(e) => updateExtraContact(index, { email: e.target.value })}
                          />
                          <FieldError message={errors[`extraContacts.${index}.email`]} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div data-field="citiesServed">
                  <label className="form-label text-foreground" htmlFor="cities-served">
                    Cities served *
                  </label>
                  <textarea
                    id="cities-served"
                    rows={3}
                    className="form-input resize-y min-h-[88px]"
                    placeholder="Davie, Naples"
                    value={form.citiesServed}
                    onChange={(e) => update("citiesServed", e.target.value)}
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">Separate cities with commas.</p>
                  <FieldError message={errors.citiesServed} />
                </div>

                <div data-field="zipCodesServed">
                  <label className="form-label text-foreground" htmlFor="zip-codes-served">
                    ZIP codes served *
                  </label>
                  <textarea
                    id="zip-codes-served"
                    rows={3}
                    className="form-input resize-y min-h-[88px]"
                    placeholder="33314, 34102"
                    value={form.zipCodesServed}
                    onChange={(e) => update("zipCodesServed", e.target.value)}
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">Use 5-digit ZIP codes, separated by commas.</p>
                  <FieldError message={errors.zipCodesServed} />
                </div>

                <fieldset className="min-w-0" data-field="alertHoursMode">
                  <legend className="form-label text-foreground">Alert hours *</legend>
                  <RadioGroup
                    value={form.alertHoursMode}
                    onValueChange={(value) => {
                      update("alertHoursMode", value as RileyAlertFloridaFormState["alertHoursMode"]);
                      clearErrors("startTime", "endTime", "alertHoursTimezone");
                    }}
                    className="gap-3"
                  >
                    <label className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 cursor-pointer">
                      <RadioGroupItem value="24/7" id="hours-247" />
                      <span className="text-sm text-foreground">24/7</span>
                    </label>
                    <label className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 cursor-pointer">
                      <RadioGroupItem value="set_hours" id="hours-set" />
                      <span className="text-sm text-foreground">Set hours</span>
                    </label>
                  </RadioGroup>
                  <FieldError message={errors.alertHoursMode} />

                  {form.alertHoursMode === "set_hours" && (
                    <div className="mt-4 grid sm:grid-cols-2 gap-4 rounded-xl border border-border p-4">
                      <div data-field="startTime">
                        <label className="form-label text-foreground" htmlFor="start-time">
                          Start time *
                        </label>
                        <input
                          id="start-time"
                          type="time"
                          className="form-input"
                          value={form.startTime}
                          onChange={(e) => update("startTime", e.target.value)}
                        />
                        <FieldError message={errors.startTime} />
                      </div>
                      <div data-field="endTime">
                        <label className="form-label text-foreground" htmlFor="end-time">
                          End time *
                        </label>
                        <input
                          id="end-time"
                          type="time"
                          className="form-input"
                          value={form.endTime}
                          onChange={(e) => update("endTime", e.target.value)}
                        />
                        <FieldError message={errors.endTime} />
                      </div>
                      <div className="sm:col-span-2" data-field="alertHoursTimezone">
                        <label className="form-label text-foreground" htmlFor="alert-timezone">
                          Time zone *
                        </label>
                        <select
                          id="alert-timezone"
                          className="form-input"
                          value={form.alertHoursTimezone}
                          onChange={(e) => update("alertHoursTimezone", e.target.value as AlertHoursTimezone | "")}
                        >
                          <option value="">Select a time zone</option>
                          <option value="America/New_York">America/New_York (Eastern)</option>
                          <option value="America/Chicago">America/Chicago (Central)</option>
                        </select>
                        <p className="mt-1.5 text-xs text-muted-foreground">{hoursHint}</p>
                        <FieldError message={errors.alertHoursTimezone} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="form-label text-foreground" htmlFor="hours-notes">
                          Days or notes (optional)
                        </label>
                        <textarea
                          id="hours-notes"
                          rows={3}
                          className="form-input resize-y"
                          placeholder="Example: Monday–Friday, closed major holidays"
                          value={form.alertHoursNotes}
                          onChange={(e) => update("alertHoursNotes", e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </fieldset>

                <fieldset className="min-w-0" data-field="alertTypes">
                  <legend className="form-label text-foreground">Alert types *</legend>
                  <p className="text-sm text-muted-foreground mb-3">Select at least one.</p>
                  <div className="space-y-3">
                    {(
                      [
                        { value: "fire_smoke", label: "Fire and smoke" },
                        { value: "water", label: "Water" },
                      ] as const
                    ).map((option) => (
                      <label key={option.value} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 cursor-pointer">
                        <Checkbox
                          className={checkboxClassName}
                          checked={form.alertTypes.includes(option.value)}
                          onCheckedChange={(checked) => toggleAlertType(option.value, checked === true)}
                        />
                        <span className="text-sm text-foreground">{option.label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-5 rounded-xl border border-dashed border-border bg-secondary/40 p-4" data-field="biohazardAlerts">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Separate alert type</p>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <Checkbox
                        className={checkboxClassName}
                        checked={form.biohazardAlerts}
                        onCheckedChange={(checked) => {
                          update("biohazardAlerts", checked === true);
                          clearErrors("alertTypes");
                        }}
                      />
                      <span className="text-sm text-foreground">Biohazard</span>
                    </label>
                  </div>
                  <FieldError message={errors.alertTypes} />
                </fieldset>

                <fieldset className="min-w-0 space-y-4" data-field="consentText">
                  <legend className="form-label text-foreground">Consent *</legend>
                  <label className="flex items-start gap-3 rounded-xl border border-border px-4 py-3 cursor-pointer">
                    <Checkbox
                      className={checkboxClassName}
                      checked={form.consentText}
                      onCheckedChange={(checked) => update("consentText", checked === true)}
                    />
                    <span className="text-sm text-foreground leading-relaxed">{CONSENT_TEXT_WORDING}</span>
                  </label>
                  <FieldError message={errors.consentText} />
                  <label className="flex items-start gap-3 rounded-xl border border-border px-4 py-3 cursor-pointer" data-field="consentContactRules">
                    <Checkbox
                      className={checkboxClassName}
                      checked={form.consentContactRules}
                      onCheckedChange={(checked) => update("consentContactRules", checked === true)}
                    />
                    <span className="text-sm text-foreground leading-relaxed">{CONSENT_CONTACT_RULES_WORDING}</span>
                  </label>
                  <FieldError message={errors.consentContactRules} />
                </fieldset>

                {submitError && (
                  <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3" role="alert" data-field="form">
                    <AlertCircle size={18} className="text-destructive shrink-0 mt-0.5" />
                    <p className="text-sm text-foreground">{submitError}</p>
                  </div>
                )}

                <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-4">
                  <p className="text-sm text-foreground leading-relaxed">{COVERAGE_NOTICE}</p>
                </div>

                <Button variant="gradient" size="xl" className="w-full" type="submit" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit"}
                </Button>
              </motion.form>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default RileyAlertFlorida;
