import { Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PlatformUsersPage() {
  return <div className="space-y-6"><div><h1 className="text-2xl font-bold">Platform users</h1><p className="text-sm text-muted-foreground">Manage users across organizations</p></div><Card><CardHeader><CardTitle>User directory</CardTitle><CardDescription>Role-authorized user records</CardDescription></CardHeader><CardContent><div className="grid min-h-64 place-items-center text-center"><div><Users className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">No user table contract is available yet.</p></div></div></CardContent></Card></div>;
}
