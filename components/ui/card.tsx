import * as React from "react";
import { cn } from "@/lib/utils";
const mk = <T extends HTMLElement>(tag: "div" | "h3" | "p", base: string, name: string) => {
  const C = React.forwardRef<T, React.HTMLAttributes<T>>(({ className, ...props }, ref) =>
    React.createElement(tag, { ref, className: cn(base, className), ...props }));
  C.displayName = name; return C;
};
const Card = mk<HTMLDivElement>("div", "rounded-lg border bg-card text-card-foreground shadow-sm", "Card");
const CardHeader = mk<HTMLDivElement>("div", "flex flex-col space-y-1.5 p-6", "CardHeader");
const CardTitle = mk<HTMLHeadingElement>("h3", "text-2xl font-semibold leading-none tracking-tight", "CardTitle");
const CardDescription = mk<HTMLParagraphElement>("p", "text-sm text-muted-foreground", "CardDescription");
const CardContent = mk<HTMLDivElement>("div", "p-6 pt-0", "CardContent");
export { Card, CardHeader, CardTitle, CardDescription, CardContent };
