import { Cloud, Code2, Globe, Layers, Rocket, ShieldCheck, ShoppingBag, Smartphone, Zap, type LucideIcon } from "lucide-react";

// ⚠️ এগুলো নমুনা নাম। আসল কোম্পানির লোগো/নাম ব্যবহার করলে তাদের অনুমতি নিন
const companies: { name: string; icon: LucideIcon }[] = [
  { name: "Acme Corp", icon: Rocket }, { name: "Globex", icon: Globe }, { name: "Initech", icon: Code2 },
  { name: "Umbrella", icon: ShieldCheck }, { name: "Hooli", icon: Cloud }, { name: "Stark Labs", icon: Zap },
  { name: "Wonka", icon: ShoppingBag }, { name: "Vertex", icon: Layers }, { name: "Nimbus", icon: Smartphone },
];
const categories = ["Software", "Design", "Marketing", "Customer Support", "Sales", "Finance", "Data Science", "Product", "HR", "DevOps", "Healthcare", "Education"];

function Row({ children, reverse = false, duration = 35 }: { children: React.ReactNode; reverse?: boolean; duration?: number }) {
  return (
    <div className="group flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max shrink-0 items-center gap-4 pr-4 group-hover:[animation-play-state:paused]"
        style={{ animation: `jh-marquee ${duration}s linear infinite ${reverse ? "reverse" : "normal"}` }}>
        {children}{children}
      </div>
    </div>
  );
}

export function TrustedMarquee() {
  return (
    <section className="border-y bg-muted/30 py-10 mt-32 mb-32">
      <style>{`@keyframes jh-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { [style*="jh-marquee"] { animation: none !important; } }`}</style>
      <p className="mb-6 text-center text-sm font-medium uppercase tracking-widest text-muted-foreground">Trusted by leading companies</p>
      <Row>
        {companies.map(({ name, icon: Icon }) => (
          <div key={name} className="flex items-center gap-2 px-6 text-xl font-bold text-muted-foreground/70 transition hover:text-foreground">
            <Icon className="h-6 w-6" />{name}
          </div>
        ))}
      </Row>
      <div className="mt-6">
        <Row reverse duration={45}>
          {categories.map((c) => (
            <span key={c} className="rounded-full border bg-background px-5 py-1.5 text-sm font-medium shadow-sm transition hover:border-primary hover:text-primary">{c}</span>
          ))}
        </Row>
      </div>
    </section>
  );
}