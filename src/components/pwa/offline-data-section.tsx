"use client";
import { useRef } from "react";
import { HardDrive, RefreshCw, Trash2, Upload, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useIndexedDB } from "@/hooks/use-indexed-db";
import { useOfflineQueue } from "@/hooks/use-offline-queue";
import { useSyncContext } from "@/providers/sync-provider";
import { toast } from "sonner";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

export function OfflineDataSection() {
  const { usage, lastSyncedAt, clearCache, exportData, importData, refresh } = useIndexedDB();
  const { pendingCount, retryAll } = useOfflineQueue();
  const { syncNow, isSyncing } = useSyncContext();
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleForceSync() {
    await syncNow();
    await retryAll();
    toast.success("Sync complete");
  }

  async function handleClear() {
    await clearCache();
    toast.success("Offline data cleared");
  }

  async function handleExport() {
    const data = await exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `founderos-offline-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Offline backup downloaded");
  }

  async function handleImportFile(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importData(parsed);
      toast.success("Offline backup restored");
    } catch {
      toast.error("Could not read backup file");
    }
  }

  const usagePct = usage && usage.quota > 0 ? Math.min(100, Math.round((usage.usage / usage.quota) * 100)) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><HardDrive className="h-4 w-4" /> Offline & Sync</CardTitle>
        <CardDescription>FounderOS keeps working without internet. Manage what&apos;s stored on this device.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-500">Storage used</span>
          <span>{usage ? `${formatBytes(usage.usage)} of ${formatBytes(usage.quota)}` : "Unavailable"}</span>
        </div>
        {usagePct !== null && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div className="h-full rounded-full bg-neutral-900 dark:bg-white" style={{ width: `${usagePct}%` }} />
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-500">Pending changes</span>
          <span>{pendingCount} not yet synced</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-500">Last synced</span>
          <span>{lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : "Never"}</span>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <Button size="sm" variant="outline" onClick={handleForceSync} disabled={isSyncing}>
            <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} /> Force sync
          </Button>
          <Button size="sm" variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export offline data
          </Button>
          <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import backup
          </Button>
          <Button size="sm" variant="destructive" onClick={handleClear}>
            <Trash2 className="h-4 w-4" /> Clear offline data
          </Button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportFile(file);
            e.target.value = "";
          }}
        />
        <Button size="sm" variant="ghost" className="w-fit" onClick={() => refresh()}>Refresh stats</Button>
      </CardContent>
    </Card>
  );
}
