"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import {
  EMPLOYMENT_LABEL,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LABEL,
  EXPERIENCE_LEVELS,
  SALARY_PERIODS,
  WORKPLACE_LABEL,
  WORKPLACE_TYPES,
  createJob,
  jobAction,
  updateJob,
  type JobInput,
  type RecruiterJob,
} from "@/lib/recruiter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { selectCls } from "@/components/dashboard/ui";

type FormState = {
  title: string;
  employmentType: string;
  workplaceType: string;
  experienceLevel: string;
  vacancies: string;
  experienceMin: string;
  experienceMax: string;
  educationLevel: string;
  country: string;
  city: string;
  address: string;
  salaryMin: string;
  salaryMax: string;
  salaryCurrency: string;
  salaryPeriod: string;
  isSalaryDisclosed: boolean;
  applicationDeadline: string;
  expiresAt: string;
  description: string;
  responsibilities: string;
  requirements: string;
  qualifications: string;
  /** Comma-separated in the form; sent to the API as string arrays. */
  requiredSkills: string;
  preferredSkills: string;
};

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function isoFromLocal(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function textValue(value: string | number | null | undefined): string {
  return value == null ? "" : String(value);
}

function initialValues(job?: RecruiterJob): FormState {
  return {
    title: job?.title ?? "",
    employmentType: job?.employmentType ?? "FULL_TIME",
    workplaceType: job?.workplaceType ?? "ONSITE",
    experienceLevel: job?.experienceLevel ?? "MID",
    vacancies: textValue(job?.vacancies ?? 1),
    experienceMin: textValue(job?.experienceMin ?? 0),
    experienceMax: textValue(job?.experienceMax),
    educationLevel: job?.educationLevel ?? "",
    country: job?.country ?? "",
    city: job?.city ?? "",
    address: job?.address ?? "",
    salaryMin: textValue(job?.salaryMin),
    salaryMax: textValue(job?.salaryMax),
    salaryCurrency: job?.salaryCurrency ?? "USD",
    salaryPeriod: job?.salaryPeriod ?? "YEAR",
    isSalaryDisclosed: job?.isSalaryDisclosed ?? false,
    applicationDeadline: toLocalInput(job?.applicationDeadline),
    expiresAt: toLocalInput(job?.expiresAt),
    description: job?.description ?? "",
    responsibilities: job?.responsibilities ?? "",
    requirements: job?.requirements ?? "",
    qualifications: job?.qualifications ?? "",
    requiredSkills: (job?.requiredSkills ?? []).join(", "),
    preferredSkills: (job?.preferredSkills ?? []).join(", "),
  };
}

/** "React, Node.js, react" -> ["React", "Node.js"] (trimmed, de-duplicated). */
function parseSkills(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(",")
    .map((skill) => skill.trim())
    .filter((skill) => {
      const key = skill.toLowerCase();
      if (!skill || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function buildPayload(values: FormState, mode: "create" | "edit"): JobInput {
  const payload: JobInput = {
    title: values.title.trim(),
    employmentType: values.employmentType,
    workplaceType: values.workplaceType,
    experienceLevel: values.experienceLevel,
    vacancies: values.vacancies.trim() === "" ? 1 : Number(values.vacancies),
    experienceMin: values.experienceMin.trim() === "" ? 0 : Number(values.experienceMin),
    salaryCurrency: (values.salaryCurrency.trim() || "USD").toUpperCase(),
    salaryPeriod: values.salaryPeriod || "YEAR",
    isSalaryDisclosed: values.isSalaryDisclosed,
    // Always sent (even empty) so editing can clear previously saved skills.
    requiredSkills: parseSkills(values.requiredSkills),
    preferredSkills: parseSkills(values.preferredSkills),
  };

  for (const key of ["description", "responsibilities", "requirements", "qualifications"] as const) {
    const value = values[key].trim();
    if (mode === "edit") payload[key] = value;
    else if (value) payload[key] = value;
  }

  for (const key of ["educationLevel", "country", "city", "address"] as const) {
    const value = values[key].trim();
    if (mode === "edit") payload[key] = value || null;
    else if (value) payload[key] = value;
  }

  for (const key of ["experienceMax", "salaryMin", "salaryMax"] as const) {
    const value = values[key].trim();
    if (value === "") {
      if (mode === "edit") payload[key] = null;
      continue;
    }
    payload[key] = Number(value);
  }

  const deadline = isoFromLocal(values.applicationDeadline);
  const expires = isoFromLocal(values.expiresAt);
  if (mode === "edit") {
    payload.applicationDeadline = deadline;
    payload.expiresAt = expires;
  } else {
    if (deadline) payload.applicationDeadline = deadline;
    if (expires) payload.expiresAt = expires;
  }

  return payload;
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function JobForm({
  mode,
  job,
  onSaved,
  onCancel,
}: {
  mode: "create" | "edit";
  job?: RecruiterJob;
  onSaved: (job: RecruiterJob) => void;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState<FormState>(() => initialValues(job));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }

  async function save(publishAfter: boolean) {
    if (busy) return;
    setBusy(publishAfter ? "publish" : "save");
    setErrors({});
    try {
      const payload = buildPayload(values, mode);
      if (mode === "create") {
        let saved = await createJob(payload);
        if (publishAfter) {
          try {
            saved = await jobAction(saved.id, "publish");
            toast.success("Job published");
          } catch (error) {
            toast.error(`Draft saved, but publishing failed: ${getErrorMessage(error)}`);
            onSaved(saved);
            return;
          }
        } else {
          toast.success("Draft saved");
        }
        onSaved(saved);
      } else {
        if (!job) return;
        const saved = await updateJob(job.id, payload);
        toast.success("Job updated");
        onSaved(saved);
      }
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(false);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Role basics</CardTitle>
          <CardDescription>The essentials candidates see first.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title" htmlFor="job-title" error={errors.title} className="sm:col-span-2">
            <Input
              id="job-title"
              value={values.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="Senior Frontend Engineer"
              maxLength={180}
              required
            />
          </Field>
          <Field label="Employment type" htmlFor="job-employmentType" error={errors.employmentType}>
            <select
              id="job-employmentType"
              className={selectCls + " w-full"}
              value={values.employmentType}
              onChange={(event) => set("employmentType", event.target.value)}
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {EMPLOYMENT_LABEL[type]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Workplace type" htmlFor="job-workplaceType" error={errors.workplaceType}>
            <select
              id="job-workplaceType"
              className={selectCls + " w-full"}
              value={values.workplaceType}
              onChange={(event) => set("workplaceType", event.target.value)}
            >
              {WORKPLACE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {WORKPLACE_LABEL[type]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Experience level" htmlFor="job-experienceLevel" error={errors.experienceLevel}>
            <select
              id="job-experienceLevel"
              className={selectCls + " w-full"}
              value={values.experienceLevel}
              onChange={(event) => set("experienceLevel", event.target.value)}
            >
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {EXPERIENCE_LABEL[level]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Openings" htmlFor="job-vacancies" error={errors.vacancies}>
            <Input
              id="job-vacancies"
              type="number"
              min={1}
              max={10000}
              step={1}
              value={values.vacancies}
              onChange={(event) => set("vacancies", event.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Min years" htmlFor="job-experienceMin" error={errors.experienceMin}>
              <Input
                id="job-experienceMin"
                type="number"
                min={0}
                max={100}
                step={1}
                value={values.experienceMin}
                onChange={(event) => set("experienceMin", event.target.value)}
              />
            </Field>
            <Field label="Max years" htmlFor="job-experienceMax" error={errors.experienceMax}>
              <Input
                id="job-experienceMax"
                type="number"
                min={0}
                max={100}
                step={1}
                value={values.experienceMax}
                onChange={(event) => set("experienceMax", event.target.value)}
                placeholder="Optional"
              />
            </Field>
          </div>
          <Field label="Education level" htmlFor="job-educationLevel" error={errors.educationLevel} hint="Optional, e.g. Bachelor's degree">
            <Input
              id="job-educationLevel"
              value={values.educationLevel}
              onChange={(event) => set("educationLevel", event.target.value)}
              maxLength={150}
              placeholder="Bachelor's degree in Computer Science"
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Location</CardTitle>
          <CardDescription>Where the role is based. Remote roles can leave the address empty.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Country" htmlFor="job-country" error={errors.country}>
            <Input
              id="job-country"
              value={values.country}
              onChange={(event) => set("country", event.target.value)}
              maxLength={100}
              placeholder="United States"
            />
          </Field>
          <Field label="City" htmlFor="job-city" error={errors.city}>
            <Input
              id="job-city"
              value={values.city}
              onChange={(event) => set("city", event.target.value)}
              maxLength={100}
              placeholder="Austin"
            />
          </Field>
          <Field label="Address" htmlFor="job-address" error={errors.address} className="sm:col-span-2">
            <Input
              id="job-address"
              value={values.address}
              onChange={(event) => set("address", event.target.value)}
              maxLength={255}
              placeholder="Street address or office details"
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Compensation</CardTitle>
          <CardDescription>Salary is only shown publicly when you choose to disclose it.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimum salary" htmlFor="job-salaryMin" error={errors.salaryMin}>
            <Input
              id="job-salaryMin"
              type="number"
              min={0}
              step="any"
              value={values.salaryMin}
              onChange={(event) => set("salaryMin", event.target.value)}
              placeholder="90000"
            />
          </Field>
          <Field label="Maximum salary" htmlFor="job-salaryMax" error={errors.salaryMax}>
            <Input
              id="job-salaryMax"
              type="number"
              min={0}
              step="any"
              value={values.salaryMax}
              onChange={(event) => set("salaryMax", event.target.value)}
              placeholder="130000"
            />
          </Field>
          <Field label="Currency" htmlFor="job-salaryCurrency" error={errors.salaryCurrency}>
            <Input
              id="job-salaryCurrency"
              value={values.salaryCurrency}
              onChange={(event) => set("salaryCurrency", event.target.value.toUpperCase())}
              maxLength={3}
              placeholder="USD"
            />
          </Field>
          <Field label="Period" htmlFor="job-salaryPeriod" error={errors.salaryPeriod}>
            <select
              id="job-salaryPeriod"
              className={selectCls + " w-full"}
              value={values.salaryPeriod}
              onChange={(event) => set("salaryPeriod", event.target.value)}
            >
              {SALARY_PERIODS.map((period) => (
                <option key={period} value={period}>
                  {period.charAt(0) + period.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex items-start gap-3 sm:col-span-2">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 rounded border-input accent-primary"
              checked={values.isSalaryDisclosed}
              onChange={(event) => set("isSalaryDisclosed", event.target.checked)}
            />
            <span>
              <span className="block text-sm font-medium">Show salary on the public job post</span>
              <span className="block text-xs text-muted-foreground">
                Leave unchecked to hide the salary range from candidates.
              </span>
            </span>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Timeline</CardTitle>
          <CardDescription>Deadlines and expiry are optional; published jobs default to 30 days.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Application deadline" htmlFor="job-applicationDeadline" error={errors.applicationDeadline}>
            <Input
              id="job-applicationDeadline"
              type="datetime-local"
              value={values.applicationDeadline}
              onChange={(event) => set("applicationDeadline", event.target.value)}
            />
          </Field>
          <Field label="Listing expiry" htmlFor="job-expiresAt" error={errors.expiresAt}>
            <Input
              id="job-expiresAt"
              type="datetime-local"
              value={values.expiresAt}
              onChange={(event) => set("expiresAt", event.target.value)}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Description</CardTitle>
          <CardDescription>Help candidates understand the role, the day-to-day and what you are looking for.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="About the role" htmlFor="job-description" error={errors.description}>
            <Textarea
              id="job-description"
              rows={4}
              value={values.description}
              onChange={(event) => set("description", event.target.value)}
              maxLength={10000}
              placeholder="What the team does and why this role matters."
            />
          </Field>
          <Field label="Responsibilities" htmlFor="job-responsibilities" error={errors.responsibilities}>
            <Textarea
              id="job-responsibilities"
              rows={4}
              value={values.responsibilities}
              onChange={(event) => set("responsibilities", event.target.value)}
              maxLength={10000}
              placeholder="What this person will own day to day."
            />
          </Field>
          <Field label="Requirements" htmlFor="job-requirements" error={errors.requirements}>
            <Textarea
              id="job-requirements"
              rows={4}
              value={values.requirements}
              onChange={(event) => set("requirements", event.target.value)}
              maxLength={10000}
              placeholder="Must-have skills and experience."
            />
          </Field>
          <Field label="Qualifications" htmlFor="job-qualifications" error={errors.qualifications}>
            <Textarea
              id="job-qualifications"
              rows={3}
              value={values.qualifications}
              onChange={(event) => set("qualifications", event.target.value)}
              maxLength={10000}
              placeholder="Nice-to-have qualifications or certifications."
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Skills</CardTitle>
          <CardDescription>
            Used by AI shortlisting to match applicants to this role. Separate skills with commas.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Required skills"
            htmlFor="job-requiredSkills"
            error={errors.requiredSkills}
            hint="Must-have skills, e.g. React, TypeScript, PostgreSQL"
          >
            <Input
              id="job-requiredSkills"
              value={values.requiredSkills}
              onChange={(event) => set("requiredSkills", event.target.value)}
              placeholder="React, TypeScript, PostgreSQL"
            />
          </Field>
          <Field
            label="Preferred skills"
            htmlFor="job-preferredSkills"
            error={errors.preferredSkills}
            hint="Nice-to-have skills, e.g. Docker, GraphQL"
          >
            <Input
              id="job-preferredSkills"
              value={values.preferredSkills}
              onChange={(event) => set("preferredSkills", event.target.value)}
              placeholder="Docker, GraphQL"
            />
          </Field>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={busy !== null}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant={mode === "create" ? "outline" : "default"} disabled={busy !== null}>
          {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "create" ? "Save as draft" : "Save changes"}
        </Button>
        {mode === "create" && (
          <Button type="button" onClick={() => void save(true)} disabled={busy !== null}>
            {busy === "publish" && <Loader2 className="h-4 w-4 animate-spin" />}
            Save &amp; publish
          </Button>
        )}
      </div>
    </form>
  );
}
