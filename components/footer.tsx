import Link from "next/link";
const cols = [
  { t: "Candidates", l: [["Browse Jobs", "/jobs"], ["My Applications", "/applications"], ["Login", "/login"]] },
  { t: "Recruiters", l: [["Post a Job", "/recruiter/new"], ["Dashboard", "/recruiter"]] },
  { t: "Company", l: [["About Us", "/about"], ["Contact", "/contact"]] },
];
export function Footer() {
  return (
    <footer className="mt-16 border-t bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-4">
        <div>
          <p className="text-lg font-bold">Hire<span className="text-primary">Flow</span></p>
          <p className="mt-2 text-sm text-muted-foreground">Connecting great people with great companies.</p>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <h4 className="mb-3 text-sm font-semibold">{c.t}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {c.l.map(([n, h]) => <li key={h}><Link href={h} className="hover:text-foreground">{n}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} HireFlow. All rights reserved.</div>
    </footer>
  );
}
