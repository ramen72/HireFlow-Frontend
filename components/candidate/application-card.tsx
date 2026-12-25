"use client";

import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, MapPin, Paperclip } from "lucide-react";
import {
  formatDate,
  formatLocation,
  formatPortalStatus,
  type PortalApplicationListItem,
} from "@/lib/candidate-portal";
import { Pill } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function ApplicationCard({
  application: a,
  detailBase = "/dashboard/applications",
}: {
  application: PortalApplicationListItem;
  detailBase?: string;
}) {
  const job = a.job;
  return (
    <Card className="transition hover:border-primary/30 hover:shadow-sm">
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/jobs/${job.slug}`} className="text-base font-semibold hover:underline">
              {job.title}
            </Link>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" />
                {job.organization.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {formatLocation(job.city, job.country)}
              </span>
            </p>
          </div>
          <Pill text={formatPortalStatus(a.status)} />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge variant="outline">{formatPortalStatus(job.employmentType)}</Badge>
          <Badge variant="secondary">{formatPortalStatus(job.workplaceType)}</Badge>
          {job.experienceLevel ? <Badge variant="secondary">{formatPortalStatus(job.experienceLevel)}</Badge> : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              Applied {formatDate(a.createdAt)}
            </span>
            {a.resume ? (
              <span className="inline-flex max-w-[220px] items-center gap-1.5">
                <Paperclip className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{a.resume.originalName}</span>
              </span>
            ) : null}
            {a.source ? <span>via {formatPortalStatus(a.source)}</span> : null}
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href={`${detailBase}/${a.id}`}>
              View details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
