import Link from "next/link";
import type { Job } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
export function JobCard({ j }: { j: Job }) {
  return (
    <Link href={`/jobs/${j.id}`} className="block h-full">
      <Card className="h-full transition hover:-translate-y-1 hover:shadow-lg">
        <CardHeader><CardTitle className="line-clamp-2 text-lg">{j.title}</CardTitle><CardDescription>{j.company} · {j.location}</CardDescription></CardHeader>
        <CardContent className="flex flex-wrap gap-2"><Badge>{j.type}</Badge><Badge variant="secondary">{j.category}</Badge></CardContent>
      </Card>
    </Link>
  );
}
