"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertCircle,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { RequireRole } from "@/components/require-role";
import { getErrorMessage, getFieldErrors } from "@/lib/http";
import { MAX_RESUME_BYTES, formatBytes } from "@/lib/files";
import {
  formatDate,
  formatPortalStatus,
  listMyProfiles,
  updateMyProfile,
  uploadResume,
  type PortalProfile,
  type PortalProfileUpdate,
} from "@/lib/candidate-portal";
import { ErrorState, Loading, PageHeader, Pill } from "@/components/dashboard/ui";
import { ResumeDownloadButton } from "@/components/candidate/resume-download-button";
import { EducationSection, ExperienceSection } from "@/components/candidate/profile-sections";
import { ParseDraftReview } from "@/components/candidate/parse-draft-review";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type ProfileForm = {
  fullName: string;
  headline: string;
  phone: string;
  location: string;
  experienceYears: string;
  linkedinUrl: string;
  portfolioUrl: string;
  skills: string;
  summary: string;
};

const EMPTY_FORM: ProfileForm = {
  fullName: "",
  headline: "",
  phone: "",
  location: "",
  experienceYears: "",
  linkedinUrl: "",
  portfolioUrl: "",
  skills: "",
  summary: "",
};

function formFromProfile(profile: PortalProfile): ProfileForm {
  return {
    fullName: profile.fullName ?? "",
    headline: profile.headline ?? "",
    phone: profile.phone ?? "",
    location: profile.location ?? "",
    experienceYears: profile.experienceYears != null ? String(profile.experienceYears) : "",
    linkedinUrl: profile.linkedinUrl ?? "",
    portfolioUrl: profile.portfolioUrl ?? "",
    skills: (profile.skills ?? []).join(", "),
    summary: profile.summary ?? "",
  };
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isValidWebUrl(value: string): boolean {
  if (value.length > 500) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function parseSkills(raw: string): string[] {
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const part of raw.split(",")) {
    const skill = part.trim();
    if (!skill) continue;
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    skills.push(skill);
  }
  return skills;
}

function validateForm(form: ProfileForm): { errors: Record<string, string>; payload?: PortalProfileUpdate } {
  const errors: Record<string, string> = {};

  const fullName = form.fullName.trim();
  if (fullName.length < 2) errors.fullName = "Full name must be at least 2 characters.";
  else if (fullName.length > 150) errors.fullName = "Full name must be 150 characters or fewer.";

  const headline = form.headline.trim();
  if (headline.length > 200) errors.headline = "Headline must be 200 characters or fewer.";

  const phone = form.phone.trim();
  if (phone.length > 30) errors.phone = "Phone must be 30 characters or fewer.";

  const location = form.location.trim();
  if (location.length > 150) errors.location = "Location must be 150 characters or fewer.";

  let experienceYears: number | null = null;
  const exp = form.experienceYears.trim();
  if (exp !== "") {
    const parsed = Number(exp);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 80) {
      errors.experienceYears = "Enter whole years between 0 and 80.";
    } else {
      experienceYears = parsed;
    }
  }

  const linkedinUrl = normalizeUrl(form.linkedinUrl);
  if (linkedinUrl && !isValidWebUrl(linkedinUrl)) {
    errors.linkedinUrl = "Enter a valid URL, e.g. linkedin.com/in/yourname.";
  }

  const portfolioUrl = normalizeUrl(form.portfolioUrl);
  if (portfolioUrl && !isValidWebUrl(portfolioUrl)) {
    errors.portfolioUrl = "Enter a valid URL, e.g. yourportfolio.com.";
  }

  const skills = parseSkills(form.skills);
  if (skills.length > 50) errors.skills = "List up to 50 skills.";
  else if (skills.some((skill) => skill.length > 50)) {
    errors.skills = "Each skill must be 50 characters or fewer.";
  }

  const summary = form.summary.trim();
  if (summary.length > 5000) errors.summary = "Summary must be 5000 characters or fewer.";

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    payload: {
      fullName,
      headline: headline || null,
      phone: phone || null,
      location: location || null,
      experienceYears,
      linkedinUrl: linkedinUrl || null,
      portfolioUrl: portfolioUrl || null,
      skills,
      summary: summary || null,
    },
  };
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function InfoTile({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function Profile() {
  const [profile, setProfile] = useState<PortalProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [parseMessage, setParseMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listMyProfiles({ limit: 1 });
      setProfile(data.items[0] ?? null);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetResumePicker() {
    setPendingFile(null);
    setResumeError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function startEdit() {
    if (!profile) return;
    setForm(formFromProfile(profile));
    setErrors({});
    setFormError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setErrors({});
    setFormError(null);
  }

  function setField(key: keyof ProfileForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || saving) return;
    const result = validateForm(form);
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0 || !result.payload) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const updated = await updateMyProfile(profile.id, result.payload);
      setProfile(updated);
      setEditing(false);
      toast.success("Profile updated");
    } catch (error) {
      const message = getErrorMessage(error);
      setFormError(message);
      setErrors(getFieldErrors(error));
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  function onPickResume(event: ChangeEvent<HTMLInputElement>) {
    setResumeError(null);
    setParseMessage(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setPendingFile(null);
      return;
    }
    if (!/\.(pdf|docx?)$/i.test(file.name)) {
      setResumeError("Choose a PDF, DOC or DOCX file.");
      setPendingFile(null);
      event.target.value = "";
      return;
    }
    if (file.size <= 0) {
      setResumeError("That file is empty. Choose another file.");
      setPendingFile(null);
      event.target.value = "";
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setResumeError("Resume must be 5 MB or smaller.");
      setPendingFile(null);
      event.target.value = "";
      return;
    }
    setPendingFile(file);
  }

  async function doUpload() {
    if (!profile || !pendingFile || uploading) return;
    setUploading(true);
    setResumeError(null);
    try {
      const result = await uploadResume(profile.id, pendingFile);
      setProfile((prev) =>
        prev && prev.id === profile.id
          ? {
              ...prev,
              resumes: [result.resume, ...prev.resumes.filter((r) => r.id !== result.resume.id)],
              parseDraft: result.parseDraft ?? prev.parseDraft,
            }
          : prev
      );
      setParseMessage(result.parseMessage);
      resetResumePicker();
      toast.success(
        result.parseDraft
          ? "Resume uploaded — review the suggested details below"
          : "Resume uploaded"
      );
    } catch (error) {
      const message = getErrorMessage(error);
      setResumeError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  const inputCls = (key: string) => (errors[key] ? "border-destructive focus-visible:ring-destructive" : "");

  return (
    <>
      <PageHeader
        title="Candidate profile"
        desc="Keep your profile and resumes up to date. They follow you across every organization you apply to."
      >
        <Button asChild variant="outline">
          <Link href="/jobs">Browse jobs</Link>
        </Button>
      </PageHeader>

      {loading ? (
        <Loading text="Loading your profile..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void load()} />
      ) : !profile ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold">We couldn&apos;t load your profile</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Your candidate profile is created with your account. Try loading it again; if this
            keeps happening, sign out and sign back in.
          </p>
          <Button className="mt-5" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
                    {initials(profile.fullName)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-semibold">{profile.fullName}</h2>
                      <Pill text={formatPortalStatus(profile.status)} />
                    </div>
                    {profile.headline ? (
                      <p className="mt-0.5 text-sm text-muted-foreground">{profile.headline}</p>
                    ) : null}
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <UserRound className="h-3.5 w-3.5" />
                      One profile for every application you submit
                    </p>
                  </div>
                </div>
                {!editing ? (
                  <Button type="button" size="sm" variant="outline" onClick={startEdit}>
                    <Pencil className="h-3.5 w-3.5" /> Edit profile
                  </Button>
                ) : null}
              </div>

              {editing ? (
                <form onSubmit={save} className="mt-6 space-y-5 border-t pt-6" noValidate>
                  {formError ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  ) : null}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" htmlFor="profile-fullName" error={errors.fullName} required>
                      <Input
                        id="profile-fullName"
                        value={form.fullName}
                        onChange={(e) => setField("fullName", e.target.value)}
                        maxLength={150}
                        autoComplete="name"
                        className={inputCls("fullName")}
                        aria-invalid={Boolean(errors.fullName)}
                      />
                    </Field>
                    <Field label="Headline" htmlFor="profile-headline" error={errors.headline}>
                      <Input
                        id="profile-headline"
                        value={form.headline}
                        onChange={(e) => setField("headline", e.target.value)}
                        maxLength={200}
                        placeholder="e.g. Senior Frontend Engineer"
                        className={inputCls("headline")}
                        aria-invalid={Boolean(errors.headline)}
                      />
                    </Field>
                    <Field
                      label="Email"
                      htmlFor="profile-email"
                      hint="Email is tied to your account and cannot be changed here."
                    >
                      <Input id="profile-email" value={profile.email} disabled readOnly />
                    </Field>
                    <Field label="Phone" htmlFor="profile-phone" error={errors.phone}>
                      <Input
                        id="profile-phone"
                        value={form.phone}
                        onChange={(e) => setField("phone", e.target.value)}
                        maxLength={30}
                        placeholder="+1 555 010 0100"
                        autoComplete="tel"
                        className={inputCls("phone")}
                        aria-invalid={Boolean(errors.phone)}
                      />
                    </Field>
                    <Field label="Location" htmlFor="profile-location" error={errors.location}>
                      <Input
                        id="profile-location"
                        value={form.location}
                        onChange={(e) => setField("location", e.target.value)}
                        maxLength={150}
                        placeholder="City, Country"
                        autoComplete="address-level2"
                        className={inputCls("location")}
                        aria-invalid={Boolean(errors.location)}
                      />
                    </Field>
                    <Field
                      label="Experience (years)"
                      htmlFor="profile-experience"
                      error={errors.experienceYears}
                    >
                      <Input
                        id="profile-experience"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={80}
                        step={1}
                        value={form.experienceYears}
                        onChange={(e) => setField("experienceYears", e.target.value)}
                        placeholder="e.g. 5"
                        className={inputCls("experienceYears")}
                        aria-invalid={Boolean(errors.experienceYears)}
                      />
                    </Field>
                    <Field label="LinkedIn URL" htmlFor="profile-linkedin" error={errors.linkedinUrl}>
                      <Input
                        id="profile-linkedin"
                        value={form.linkedinUrl}
                        onChange={(e) => setField("linkedinUrl", e.target.value)}
                        maxLength={500}
                        placeholder="linkedin.com/in/yourname"
                        inputMode="url"
                        className={inputCls("linkedinUrl")}
                        aria-invalid={Boolean(errors.linkedinUrl)}
                      />
                    </Field>
                    <Field label="Portfolio URL" htmlFor="profile-portfolio" error={errors.portfolioUrl}>
                      <Input
                        id="profile-portfolio"
                        value={form.portfolioUrl}
                        onChange={(e) => setField("portfolioUrl", e.target.value)}
                        maxLength={500}
                        placeholder="yourportfolio.com"
                        inputMode="url"
                        className={inputCls("portfolioUrl")}
                        aria-invalid={Boolean(errors.portfolioUrl)}
                      />
                    </Field>
                    <Field
                      label="Skills"
                      htmlFor="profile-skills"
                      error={errors.skills}
                      hint="Separate skills with commas — up to 50."
                      className="sm:col-span-2"
                    >
                      <Input
                        id="profile-skills"
                        value={form.skills}
                        onChange={(e) => setField("skills", e.target.value)}
                        placeholder="React, TypeScript, Node.js"
                        className={inputCls("skills")}
                        aria-invalid={Boolean(errors.skills)}
                      />
                    </Field>
                    <Field
                      label="Summary"
                      htmlFor="profile-summary"
                      error={errors.summary}
                      className="sm:col-span-2"
                    >
                      <Textarea
                        id="profile-summary"
                        value={form.summary}
                        onChange={(e) => setField("summary", e.target.value)}
                        maxLength={5000}
                        rows={5}
                        placeholder="A short introduction highlighting your strengths and what you are looking for."
                        className={inputCls("summary")}
                        aria-invalid={Boolean(errors.summary)}
                      />
                      <p className="text-right text-xs text-muted-foreground">
                        {form.summary.length}/5000
                      </p>
                    </Field>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" disabled={saving}>
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {saving ? "Saving..." : "Save changes"}
                    </Button>
                    <Button type="button" variant="outline" onClick={cancelEdit} disabled={saving}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="mt-6 space-y-6 border-t pt-6">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <InfoTile icon={Mail} label="Email" value={profile.email} />
                    <InfoTile icon={Phone} label="Phone" value={profile.phone || "Not added"} />
                    <InfoTile icon={MapPin} label="Location" value={profile.location || "Not added"} />
                    <InfoTile
                      icon={Clock}
                      label="Experience"
                      value={
                        profile.experienceYears != null
                          ? `${profile.experienceYears} ${profile.experienceYears === 1 ? "year" : "years"}`
                          : "Not added"
                      }
                    />
                  </div>

                  {profile.linkedinUrl || profile.portfolioUrl ? (
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                      {profile.linkedinUrl ? (
                        <a
                          href={profile.linkedinUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1.5 text-primary hover:underline"
                        >
                          LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                      {profile.portfolioUrl ? (
                        <a
                          href={profile.portfolioUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1.5 text-primary hover:underline"
                        >
                          Portfolio <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  <div>
                    <h3 className="mb-2 text-sm font-semibold">Skills</h3>
                    {profile.skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {profile.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No skills added yet.</p>
                    )}
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-semibold">Summary</h3>
                    {profile.summary ? (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                        {profile.summary}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">No summary added yet.</p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {profile.parseDraft ? (
            <ParseDraftReview
              key={profile.parseDraft.id}
              profile={profile}
              draft={profile.parseDraft}
              onResolved={setProfile}
            />
          ) : null}

          <ExperienceSection
            profileId={profile.id}
            items={profile.experiences}
            onChange={(experiences) =>
              setProfile((prev) => (prev ? { ...prev, experiences } : prev))
            }
          />

          <EducationSection
            profileId={profile.id}
            items={profile.education}
            onChange={(education) =>
              setProfile((prev) => (prev ? { ...prev, education } : prev))
            }
          />

          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="text-lg">Resumes</CardTitle>
                <CardDescription>
                  PDF, DOC or DOCX · up to 5 MB. After upload we suggest profile details you can
                  review before applying. Recruiters can only access the resumes you attach to
                  their applications, or ones their team uploads.
                </CardDescription>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={onPickResume}
                aria-label="Choose a resume file"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="h-3.5 w-3.5" /> Choose file
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {pendingFile ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate font-medium">{pendingFile.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatBytes(pendingFile.size)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void doUpload()}
                      disabled={uploading}
                    >
                      {uploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {uploading ? "Uploading..." : "Upload resume"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={resetResumePicker}
                      disabled={uploading}
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </Button>
                  </span>
                </div>
              ) : null}

              {resumeError ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {resumeError}
                </p>
              ) : null}

              {parseMessage ? (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  {parseMessage}
                </p>
              ) : null}

              {profile.resumes.length === 0 ? (
                <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No resumes uploaded yet. Upload one so recruiters can review it with your
                  applications.
                </p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {profile.resumes.map((resume) => (
                    <li
                      key={resume.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{resume.originalName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatBytes(resume.sizeBytes)} · Uploaded {formatDate(resume.createdAt)}
                          </p>
                        </div>
                      </div>
                      <ResumeDownloadButton profileId={profile.id} resume={resume} />
                    </li>
                  ))}
                </ul>
              )}

              <p className="text-xs text-muted-foreground">
                When you apply, you choose which resume to attach; your most recent one is used by
                default.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

export default function ProfilePage() {
  return (
    <RequireRole role="candidate">
      <Profile />
    </RequireRole>
  );
}
