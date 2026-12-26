"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Check, Loader2, Sparkles, X } from "lucide-react";
import { getErrorMessage } from "@/lib/http";
import {
  PARSE_DRAFT_PROFILE_FIELDS,
  applyParseDraft,
  dismissParseDraft,
  formatMonthRange,
  type ApplyParseDraftInput,
  type ParseDraftProfileField,
  type PortalParseDraft,
  type PortalProfile,
} from "@/lib/candidate-portal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const FIELD_LABEL: Record<ParseDraftProfileField, string> = {
  fullName: "Full name",
  phone: "Phone",
  location: "Location",
  headline: "Headline",
  summary: "Summary",
  skills: "Skills",
  experienceYears: "Experience (years)",
  linkedinUrl: "LinkedIn URL",
  portfolioUrl: "Portfolio URL",
};

function formatValue(field: ParseDraftProfileField | null, value: unknown): string {
  if (value === undefined || value === null || value === "") return "Not set";
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "Not set";
  }
  if (field === "experienceYears") {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? `${numeric} ${numeric === 1 ? "year" : "years"}` : String(value);
  }
  return String(value);
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    return JSON.stringify(a ?? []) === JSON.stringify(b ?? []);
  }
  const normalize = (value: unknown) =>
    value === undefined || value === null ? "" : String(value).trim();
  return normalize(a) === normalize(b);
}

function CheckboxRow({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/40 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-input accent-primary"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}

export function ParseDraftReview({
  profile,
  draft,
  onResolved,
}: {
  profile: PortalProfile;
  draft: PortalParseDraft;
  onResolved: (profile: PortalProfile) => void;
}) {
  const suggestions = draft.draft ?? {};
  const availableFields = PARSE_DRAFT_PROFILE_FIELDS.filter((field) => {
    const value = suggestions[field];
    if (value === undefined) return false;
    if (Array.isArray(value)) return value.length > 0;
    return true;
  });
  const draftExperiences = suggestions.experiences ?? [];
  const draftEducation = suggestions.education ?? [];

  const [selectedFields, setSelectedFields] = useState<Set<ParseDraftProfileField>>(
    () => new Set(availableFields)
  );
  const [selectedExperiences, setSelectedExperiences] = useState<Set<number>>(
    () => new Set(draftExperiences.map((_, index) => index))
  );
  const [selectedEducation, setSelectedEducation] = useState<Set<number>>(
    () => new Set(draftEducation.map((_, index) => index))
  );
  const [busy, setBusy] = useState<"apply" | "dismiss" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDismiss, setConfirmDismiss] = useState(false);

  const totalSelected = selectedFields.size + selectedExperiences.size + selectedEducation.size;

  function toggleField(field: ParseDraftProfileField, checked: boolean) {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (checked) next.add(field);
      else next.delete(field);
      return next;
    });
  }

  function toggleIndex(
    setter: React.Dispatch<React.SetStateAction<Set<number>>>,
    index: number,
    checked: boolean
  ) {
    setter((prev) => {
      const next = new Set(prev);
      if (checked) next.add(index);
      else next.delete(index);
      return next;
    });
  }

  async function applySelected() {
    if (busy || totalSelected === 0) return;
    const payload: ApplyParseDraftInput = {};
    if (selectedFields.size > 0) {
      payload.profileFields = PARSE_DRAFT_PROFILE_FIELDS.filter((field) => selectedFields.has(field));
    }
    if (selectedExperiences.size > 0) {
      payload.experienceIndices = [...selectedExperiences].sort((a, b) => a - b);
    }
    if (selectedEducation.size > 0) {
      payload.educationIndices = [...selectedEducation].sort((a, b) => a - b);
    }

    setBusy("apply");
    setError(null);
    try {
      const result = await applyParseDraft(profile.id, draft.id, payload);
      const applied = result.applied;
      const parts: string[] = [];
      if (applied.profileFields.length > 0) {
        parts.push(`${applied.profileFields.length} profile ${applied.profileFields.length === 1 ? "field" : "fields"}`);
      }
      if (applied.experiences > 0) {
        parts.push(`${applied.experiences} work ${applied.experiences === 1 ? "entry" : "entries"}`);
      }
      if (applied.education > 0) {
        parts.push(`${applied.education} education ${applied.education === 1 ? "entry" : "entries"}`);
      }
      const skipped = applied.skippedExperiences + applied.skippedEducation;
      if (parts.length > 0 && skipped > 0) {
        toast.success(`Applied ${parts.join(", ")} · ${skipped} duplicate ${skipped === 1 ? "entry" : "entries"} skipped`);
      } else if (parts.length > 0) {
        toast.success(`Applied ${parts.join(", ")}`);
      } else if (skipped > 0) {
        toast.info("Selected entries were already on your profile — nothing duplicated");
      } else {
        toast.success("Resume suggestions applied");
      }
      onResolved(result.profile);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  }

  async function discardSuggestions() {
    if (busy) return;
    setBusy("dismiss");
    setError(null);
    try {
      const result = await dismissParseDraft(profile.id, draft.id);
      toast.success("Resume suggestions dismissed");
      onResolved(result.profile);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      setConfirmDismiss(false);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  }

  const parserLabel = draft.parser === "DETERMINISTIC" ? "Rule-based suggestions" : "AI-assisted suggestions";

  return (
    <Card className="border-primary/30">
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-4 w-4 text-primary" /> Review resume suggestions
            </CardTitle>
            <CardDescription>
              Parsed from{" "}
              <span className="font-medium text-foreground">
                {draft.resume?.originalName ?? "your latest resume"}
              </span>
              . Nothing on your profile changes until you apply the items you select.
            </CardDescription>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            {parserLabel}
          </span>
        </div>
        {draft.warnings.length > 0 ? (
          <ul className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-muted-foreground">
            {draft.warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {availableFields.length > 0 ? (
          <section>
            <h3 className="mb-2 text-sm font-semibold">Profile details</h3>
            <div className="grid gap-2 md:grid-cols-2">
              {availableFields.map((field) => {
                const suggested = suggestions[field];
                const current = profile[field];
                const matches = sameValue(suggested, current);
                return (
                  <CheckboxRow
                    key={field}
                    checked={selectedFields.has(field)}
                    onChange={(checked) => toggleField(field, checked)}
                    disabled={busy !== null}
                  >
                    <span className="block text-sm font-medium">{FIELD_LABEL[field]}</span>
                    {matches ? (
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Matches your current profile: {formatValue(field, current)}
                      </span>
                    ) : (
                      <>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          Current: {formatValue(field, current)}
                        </span>
                        <span className="mt-0.5 block whitespace-pre-line break-words text-sm font-medium text-foreground">
                          Suggested: {formatValue(field, suggested)}
                        </span>
                      </>
                    )}
                  </CheckboxRow>
                );
              })}
            </div>
          </section>
        ) : null}

        {draftExperiences.length > 0 ? (
          <section>
            <h3 className="mb-2 text-sm font-semibold">
              Work experience <span className="font-normal text-muted-foreground">({draftExperiences.length})</span>
            </h3>
            <div className="space-y-2">
              {draftExperiences.map((item, index) => {
                const range = formatMonthRange(item.startDate, item.endDate, item.isCurrent ?? false);
                return (
                  <CheckboxRow
                    key={`${item.company}-${item.title}-${index}`}
                    checked={selectedExperiences.has(index)}
                    onChange={(checked) => toggleIndex(setSelectedExperiences, index, checked)}
                    disabled={busy !== null}
                  >
                    <span className="block text-sm font-medium">{item.title}</span>
                    <span className="block text-sm text-muted-foreground">
                      {[item.company, item.location].filter(Boolean).join(" · ")}
                      {range ? ` · ${range}` : ""}
                    </span>
                    {item.description ? (
                      <span className="mt-1 block whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </CheckboxRow>
                );
              })}
            </div>
          </section>
        ) : null}

        {draftEducation.length > 0 ? (
          <section>
            <h3 className="mb-2 text-sm font-semibold">
              Education <span className="font-normal text-muted-foreground">({draftEducation.length})</span>
            </h3>
            <div className="space-y-2">
              {draftEducation.map((item, index) => {
                const range = formatMonthRange(item.startDate, item.endDate, false);
                const subtitle = [item.degree, item.fieldOfStudy].filter(Boolean).join(", ");
                return (
                  <CheckboxRow
                    key={`${item.institution}-${item.degree ?? ""}-${index}`}
                    checked={selectedEducation.has(index)}
                    onChange={(checked) => toggleIndex(setSelectedEducation, index, checked)}
                    disabled={busy !== null}
                  >
                    <span className="block text-sm font-medium">{item.institution}</span>
                    {subtitle ? <span className="block text-sm text-muted-foreground">{subtitle}</span> : null}
                    {range ? <span className="block text-xs text-muted-foreground">{range}</span> : null}
                    {item.description ? (
                      <span className="mt-1 block whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </CheckboxRow>
                );
              })}
            </div>
          </section>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-xs text-muted-foreground">
            {totalSelected === 0
              ? "Select at least one suggestion to apply."
              : `${totalSelected} ${totalSelected === 1 ? "suggestion" : "suggestions"} selected`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {!confirmDismiss ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDismiss(true)}
                disabled={busy !== null}
              >
                <X className="h-3.5 w-3.5" /> Dismiss
              </Button>
            ) : (
              <span className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-destructive/25 bg-destructive/5 p-1.5">
                <span className="px-1 text-xs text-destructive">Discard these suggestions?</span>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => void discardSuggestions()}
                  disabled={busy !== null}
                >
                  {busy === "dismiss" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                  Discard
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDismiss(false)}
                  disabled={busy !== null}
                >
                  Keep
                </Button>
              </span>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => void applySelected()}
              disabled={busy !== null || totalSelected === 0}
            >
              {busy === "apply" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              {busy === "apply" ? "Applying..." : "Apply selected"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
