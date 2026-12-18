import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
export default function SettingsPage() {
  return <div className="space-y-6"><h1 className="text-2xl font-bold">Platform settings</h1><Card><CardHeader><CardTitle>General settings</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Platform settings are not exposed by the documented backend contract.</p></CardContent></Card></div>;
}
