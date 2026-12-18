import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
export default function RolesPage() {
  return <div className="space-y-6"><div><h1 className="text-2xl font-bold">Roles</h1><p className="text-sm text-muted-foreground">Configure platform and organization roles</p></div><Card><CardHeader><CardTitle>Role configuration</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Role management should be enabled only when backend role and permission endpoints are available.</p></CardContent></Card></div>;
}
