"use client";
import { useSession } from "next-auth/react";
import { Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/layout/theme-provider";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { OfflineDataSection } from "@/components/pwa/offline-data-section";

export default function SettingsPage() {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();

  async function handleExport() {
    const res = await fetch("/api/export");
    const json = await res.json();
    if (!json.success) {
      toast.error("Export failed");
      return;
    }
    const blob = new Blob([JSON.stringify(json.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `founderos-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Data exported");
  }

  const initials = session?.user?.name?.split(" ").map((n) => n[0]).join("").slice(0, 2) || "U";

  return (
    <div className="mx-auto max-w-2xl flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-neutral-500">Manage your account and preferences.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Profile</CardTitle><CardDescription>Your account information</CardDescription></CardHeader>
        <CardContent className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarImage src={session?.user?.image ?? undefined} />
            <AvatarFallback className="text-lg">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{session?.user?.name}</p>
            <p className="text-sm text-neutral-500">{session?.user?.email}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle><CardDescription>Customize how FounderOS looks</CardDescription></CardHeader>
        <CardContent>
          <Label className="mb-2 block">Theme</Label>
          <div className="flex gap-2">
            {(["light", "dark", "system"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={cn(
                  "flex-1 rounded-lg border px-4 py-2 text-sm capitalize transition-colors",
                  theme === t ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900" : "border-neutral-200 dark:border-neutral-800"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Data</CardTitle><CardDescription>Export all your FounderOS data as JSON</CardDescription></CardHeader>
        <CardContent>
          <Button variant="outline" onClick={handleExport}><Download className="h-4 w-4" /> Export data</Button>
        </CardContent>
      </Card>

      <OfflineDataSection />
    </div>
  );
}
