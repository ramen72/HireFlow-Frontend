"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import { useActiveOrganization } from "@/lib/organizations";
import {
  INTERVIEW_MODES,
  INTERVIEW_MODE_LABEL,
  browserTimeZone,
  createInterview,
  eligibleInterviewers,
  isoToZonedInput,
  listOrganizationMembers,
  timezoneLabel,
  timezoneOptions,
  updateInterview,
  zonedInputToIso,
  type InterviewMode,
  type OrganizationMember,
  type RecruiterInterview,
} from "@/lib/interviews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { selectCls } from "@/components/dashboard/ui";

type FormState = {
  title: string;
  mode: InterviewMode;
  scheduledAtLocal: string;
  durationMinutes: string;
  timezone: string;
  interviewerId: string;
  panelistIds: string[];
  location: string;
  notes: string;
};

function initialValues(interview?: RecruiterInterview): FormState {
  if (!interview) {
    return {
      title: "",
      mode: "VIDEO",
      scheduledAtLocal: "",
      durationMinutes: "60",
      timezone: browserTimeZone(),
      interviewerId: "",
      panelistIds: [],
      location: "",
      notes: "",
    };
  }
  const timezone = interview.timezone || browserTimeZone();
  return {
    title: interview.title,
    mode: interview.mode,
    scheduledAtLocal: isoToZonedInput(interview.scheduledAt, timezone),
    durationMinutes: String(interview.durationMinutes),
    timezone,
    interviewerId: interview.interviewerId,
    panelistIds: interview.panelists
      .filter((panelist) => panelist.userId !== interview.interviewerId)
      .map((panelist) => panelist.userId),
    location: interview.location ?? "",
    notes: interview.notes ?? "",
  };
}

function Field({ label, htmlFor, error, hint, children }: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export function InterviewForm({
  applicationId,
  interview,
  onSaved,
  onCancel,
}: {
  applicationId?: string;
  interview?: RecruiterInterview;
  onSaved: (interview: RecruiterInterview) => void;
  onCancel?: () => void;
}) {
  const org = useActiveOrganization();
  const orgId = org.active?.id ?? null;
  const editing = Boolean(interview);
  const [values, setValues] = useState<FormState>(() => initialValues(interview));
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [membersKey, setMembersKey] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    setMembersLoading(true);
    setMembersError(null);
    listOrganizationMembers(orgId)
      .then((list) => {
        if (!cancelled) setMembers(list);
      })
      .catch((error) => {
        if (!cancelled) setMembersError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setMembersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orgId, membersKey]);

  const interviewers = useMemo(() => eligibleInterviewers(members), [members]);
  const zones = useMemo(() => timezoneOptions(values.timezone), [values.timezone]);

  // Preserve the current interviewer in the dropdown even if they are not in the eligible member list.
  const interviewerOptions = useMemo(() => {
    if (!values.interviewerId || interviewers.some((member) => member.userId === values.interviewerId)) {
      return interviewers.map((member) => ({ id: member.userId, name: member.user.name, email: member.user.email }));
    }
    const current = interview?.panelists.find((panelist) => panelist.userId === values.interviewerId)?.user ??
      (interview?.interviewer?.id === values.interviewerId ? interview.interviewer : null) ?? {
        id: values.interviewerId,
        name: "Current interviewer",
        email: "",
      };
    return [
      { id: current.id, name: current.name, email: current.email },
      ...interviewers.map((member) => ({ id: member.userId, name: member.user.name, email: member.user.email })),
    ];
  }, [interviewers, interview, values.interviewerId]);

  const panelCandidates = useMemo(
    () => interviewers.filter((member) => member.userId !== values.interviewerId),
    [interviewers, values.interviewerId]
  );

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const reloadMembers = useCallback(() => setMembersKey((key) => key + 1), []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;

    const nextErrors: Record<string, string> = {};
    const title = values.title.trim();
    if (title.length < 2) nextErrors.title = "Title must be at least 2 characters";
    if (!values.interviewerId) nextErrors.interviewerId = "Select an interviewer";
    const duration = Number(values.durationMinutes);
    if (!Number.isInteger(duration) || duration < 15 || duration > 480) {
      nextErrors.durationMinutes = "Duration must be 15–480 minutes";
    }
    const scheduledAt = zonedInputToIso(values.scheduledAtLocal, values.timezone);
    if (!scheduledAt) {
      nextErrors.scheduledAt = "Enter a valid date and time";
    } else if (new Date(scheduledAt).getTime() <= Date.now()) {
      nextErrors.scheduledAt = "Interview must be scheduled in the future";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy(true);
    setErrors({});
    try {
      const location = values.location.trim();
      const notes = values.notes.trim();
      const extras = values.panelistIds.filter((id) => id !== values.interviewerId);
      let saved: RecruiterInterview;

      if (editing && interview) {
        saved = await updateInterview(interview.id, {
          interviewerId: values.interviewerId,
          panelistIds: [values.interviewerId, ...extras],
          title,
          mode: values.mode,
          scheduledAt: scheduledAt as string,
          durationMinutes: duration,
          timezone: values.timezone,
          location: location || null,
          notes: notes || null,
        });
        toast.success("Interview updated");
      } else {
        if (!applicationId) throw new Error("Missing application for interview scheduling");
        saved = await createInterview({
          applicationId,
          interviewerId: values.interviewerId,
          ...(extras.length > 0 ? { panelistIds: extras } : {}),
          title,
          mode: values.mode,
          scheduledAt: scheduledAt as string,
          durationMinutes: duration,
          timezone: values.timezone,
          ...(location ? { location } : {}),
          ...(notes ? { notes } : {}),
        });
        toast.success("Interview scheduled");
      }
      onSaved(saved);
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        toast.error("Please fix the highlighted fields");
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Interview title" htmlFor="interview-title" error={errors.title}>
            <Input
              id="interview-title"
              value={values.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="e.g. Technical Interview — Frontend"
              maxLength={160}
              disabled={busy}
            />
          </Field>
        </div>

        <Field label="Format" htmlFor="interview-mode" error={errors.mode}>
          <select
            id="interview-mode"
            className={selectCls + " h-10 w-full"}
            value={values.mode}
            onChange={(event) => set("mode", event.target.value as InterviewMode)}
            disabled={busy}
          >
            {INTERVIEW_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {INTERVIEW_MODE_LABEL[mode]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Duration (minutes)" htmlFor="interview-duration" error={errors.durationMinutes}>
          <Input
            id="interview-duration"
            type="number"
            min={15}
            max={480}
            step={5}
            value={values.durationMinutes}
            onChange={(event) => set("durationMinutes", event.target.value)}
            disabled={busy}
          />
        </Field>

        <Field label="Date & time" htmlFor="interview-date" error={errors.scheduledAt ?? errors.scheduledAtLocal}>
          <Input
            id="interview-date"
            type="datetime-local"
            value={values.scheduledAtLocal}
            onChange={(event) => set("scheduledAtLocal", event.target.value)}
            disabled={busy}
          />
        </Field>

        <Field label="Timezone" htmlFor="interview-timezone" error={errors.timezone}>
          <select
            id="interview-timezone"
            className={selectCls + " h-10 w-full"}
            value={values.timezone}
            onChange={(event) => set("timezone", event.target.value)}
            disabled={busy}
          >
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {timezoneLabel(zone)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Interviewer"
          htmlFor="interview-interviewer"
          error={errors.interviewerId ?? errors.interviewer}
          hint="The interviewer is automatically added to the panel."
        >
          {membersLoading ? (
            <div className="flex h-10 items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading team...
            </div>
          ) : membersError ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-destructive">
              <span>{membersError}</span>
              <Button type="button" size="sm" variant="outline" onClick={reloadMembers}>
                Retry
              </Button>
            </div>
          ) : (
            <select
              id="interview-interviewer"
              className={selectCls + " h-10 w-full"}
              value={values.interviewerId}
              onChange={(event) => {
                const nextId = event.target.value;
                setValues((prev) => ({
                  ...prev,
                  interviewerId: nextId,
                  panelistIds: prev.panelistIds.filter((id) => id !== nextId),
                }));
                setErrors((prev) => {
                  if (!prev.interviewerId) return prev;
                  const next = { ...prev };
                  delete next.interviewerId;
                  return next;
                });
              }}
              disabled={busy}
            >
              <option value="">Select an interviewer</option>
              {interviewerOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                  {option.email ? ` · ${option.email}` : ""}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label="Location or meeting link" htmlFor="interview-location" error={errors.location}>
          <Input
            id="interview-location"
            value={values.location}
            onChange={(event) => set("location", event.target.value)}
            placeholder="e.g. Google Meet link or office address"
            maxLength={500}
            disabled={busy}
          />
        </Field>

        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-medium">Panel</p>
          {membersLoading ? (
            <p className="text-sm text-muted-foreground">Loading team members...</p>
          ) : panelCandidates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No other interviewer-capable members are available in this organization.
            </p>
          ) : (
            <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2">
              {panelCandidates.map((member) => {
                const checked = values.panelistIds.includes(member.userId);
                return (
                  <label key={member.userId} className="flex items-center gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-input accent-primary"
                      checked={checked}
                      onChange={(event) => {
                        const next = event.target.checked
                          ? [...values.panelistIds, member.userId]
                          : values.panelistIds.filter((id) => id !== member.userId);
                        set("panelistIds", next);
                      }}
                      disabled={busy}
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{member.user.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {member.user.email} · {member.role.replace(/_/g, " ").toLowerCase()}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          {errors.panelistIds ? <p className="mt-1 text-xs text-destructive">{errors.panelistIds}</p> : null}
        </div>

        <div className="sm:col-span-2">
          <Field label="Notes for the panel (optional)" htmlFor="interview-notes" error={errors.notes}>
            <Textarea
              id="interview-notes"
              value={values.notes}
              onChange={(event) => set("notes", event.target.value)}
              placeholder="Focus areas, prep material, or logistics..."
              maxLength={2000}
              disabled={busy}
            />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy || membersLoading || Boolean(membersError)}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {editing ? "Save changes" : "Schedule interview"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
