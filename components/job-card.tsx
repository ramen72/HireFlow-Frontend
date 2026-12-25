import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

/** Minimal shape needed by a job card; both public API jobs and legacy local jobs match it. */
export type JobCardItem = {
  id: string;
  slug?: string;
  title: string;
  company: string;
  location: string;
  type: string;
  category: string;
};

export function JobCard({ j }: { j: JobCardItem }) {
  return (
    <Link href={`/jobs/${j.slug ?? j.id}`} className="block h-full">
      <Card className="h-full transition hover:-translate-y-1 hover:shadow-lg">
        <CardHeader>
          <CardTitle className="line-clamp-2 text-lg">{j.title}</CardTitle>
          <CardDescription>{j.company} · {j.location}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge>{j.type}</Badge>
          <Badge variant="secondary">{j.category}</Badge>
        </CardContent>
      </Card>
    </Link>
  );
}
