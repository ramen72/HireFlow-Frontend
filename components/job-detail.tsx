"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Briefcase, CalendarClock, Loader2, MapPin } from "lucide-react";
import { BACKEND_ROLE_LABEL, useUser } from "@/lib/auth";
import type { JobListing } from "@/lib/api";
import { applyToJob, formatDate, formatPortalStatus, listMyProfiles, type PortalResume } from "@/lib/candidate-portal";
import { getErrorMessage } from "@/lib/http";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { selectCls } from "@/components/dashboard/ui";

function DetailSection({ title, text }: { title: string; text?: string | null }) {
  if (!text?.trim()) return null;
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{text}</p>
    </section>
  );
}

export function JobDetail({ job }: { job: JobListing }) {
  const { user, ready } = useUser();
  const router = useRouter();
  const isCandidate = user?.backendRole === "CANDIDATE";

  const [resumes, setResumes] = useState<PortalResume[]>([]);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeId, setResumeId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isCandidate) {
      setResumes([]);
      return;
    }
    let active = true;
    setResumeLoading(true);
    listMyProfiles({ limit: 100 })
      .then((data) => {
        if (!active) return;
        const profile = data.items.find((p) => p.organizationId === job.organization.id);
        setResumes(profile?.resumes ?? []);
      })
      .catch(() => {
        if (active) setResumes([]);
      })
      .finally(() => {
        if (active) setResumeLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isCandidate, job.organization.id]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload: { jobId: string; coverLetter?: string; resumeId?: string } = { jobId: job.id };
      const letter = coverLetter.trim();
      if (letter) payload.coverLetter = letter;
      if (resumeId) payload.resumeId = resumeId;
      await applyToJob(payload);
      setSubmitted(true);
      toast.success("Application submitted!");
      router.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const meta = [job.type, formatPortalStatus(job.workplaceType), formatPortalStatus(job.experienceLevel)].filter(Boolean);

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">{job.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Briefcase className="h-4 w-4" />{job.company}</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{job.location}</span>
            </p>
          </div>
          <Badge variant="secondary">{job.salaryText}</Badge>
        </div>

        <div className="my-4 flex flex-wrap gap-2">
          {meta.map((item) => (
            <Badge key={item}>{item}</Badge>
          ))}
          {job.vacancies ? <Badge variant="outline">{job.vacancies} {job.vacancies === 1 ? "opening" : "openings"}</Badge> : null}
        </div>

        {(job.applicationDeadline || job.expiresAt) && (
          <p className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" />
            {job.applicationDeadline ? `Apply by ${formatDate(job.applicationDeadline)}` : `Closing ${formatDate(job.expiresAt)}`}
          </p>
        )}

        <DetailSection title="About the role" text={job.description} />
        <DetailSection title="Responsibilities" text={job.responsibilities} />
        <DetailSection title="Requirements" text={job.requirements} />
        <DetailSection title="Qualifications" text={job.qualifications} />
        {!job.description && !job.responsibilities && !job.requirements && !job.qualifications && (
          <p className="mt-6 text-sm text-muted-foreground">No description has been provided for this role.</p>
        )}
      </div>

      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle className="text-xl">Apply now</CardTitle>
          <CardDescription>Your application goes directly to {job.company}&apos;s hiring team.</CardDescription>
        </CardHeader>
        <CardContent>
          {!ready ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Checking your session...</p>
          ) : !user ? (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">Sign in with a candidate account to apply for this role.</p>
              <Button asChild className="w-full">
                <Link href={`/login?next=${encodeURIComponent(`/jobs/${job.slug}`)}`}>Log in to apply</Link>
              </Button>
            </div>
          ) : !isCandidate ? (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                Only candidate accounts can apply to jobs. You are signed in as {BACKEND_ROLE_LABEL[user.backendRole]}.
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link href="/dashboard">Go to dashboard</Link>
              </Button>
            </div>
          ) : submitted ? (
            <div className="space-y-3 text-sm">
              <p className="font-medium text-green-600">Your application was submitted.</p>
              <p className="text-muted-foreground">You can track its status, interviews and offers from your dashboard.</p>
              <Button asChild className="w-full"><Link href="/dashboard/applications">View my applications</Link></Button>
              <Button asChild variant="outline" className="w-full"><Link href="/jobs">Browse more jobs</Link></Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="coverLetter" className="text-sm font-medium">Cover letter <span className="font-normal text-muted-foreground">(optional)</span></label>
                <Textarea
                  id="coverLetter"
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  maxLength={5000}
                  rows={5}
                  placeholder="Tell the hiring team why you are a great fit..."
                />
                <p className="text-right text-xs text-muted-foreground">{coverLetter.length}/5000</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="resume" className="text-sm font-medium">Resume</label>
                {resumeLoading ? (
                  <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading your resumes...</p>
                ) : resumes.length > 0 ? (
                  <>
                    <select id="resume" className={`${selectCls} w-full`} value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                      <option value="">No resume attached</option>
                      {resumes.map((resume) => (
                        <option key={resume.id} value={resume.id}>{resume.originalName}</option>
                      ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                      Manage resumes in your <Link href="/dashboard/profile" className="underline underline-offset-2">profile</Link>.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No resume on file for this organization yet. Apply now and upload a resume from your{" "}
                    <Link href="/dashboard/profile" className="underline underline-offset-2">profile</Link>.
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? "Submitting..." : "Submit application"}
              </Button>
              <p className="text-xs text-muted-foreground">
                By applying you agree that {job.company} can review your profile and resume.
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
