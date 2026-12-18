import { Building2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OrganizationsPage() {
  return (
    <div className="space-y-6"><div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">Organizations</h1><p className="text-sm text-muted-foreground">Manage platform organizations</p></div><Button><Plus className="mr-2 h-4 w-4" />Create organization</Button></div>
      <Card><CardHeader><CardTitle>Organization directory</CardTitle><CardDescription>No organization endpoints are currently documented in the backend contract</CardDescription></CardHeader><CardContent><div className="grid min-h-64 place-items-center text-center"><div><Building2 className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">Connect the organization API before listing records.</p></div></div></CardContent></Card>
    </div>
  );
}
