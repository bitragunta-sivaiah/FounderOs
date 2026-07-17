"use client";
import { useState } from "react";
import { Plus, BookOpen, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { useJournalEntries, useCreateJournal, useDeleteJournal } from "@/hooks/use-journal";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

const MOODS = { great: "😄 Great", good: "🙂 Good", okay: "😐 Okay", bad: "🙁 Bad", terrible: "😞 Terrible" };

export default function JournalPage() {
  const [search, setSearch] = useState("");
  const { data: entries, isLoading } = useJournalEntries(search);
  const createEntry = useCreateJournal();
  const deleteEntry = useDeleteJournal();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", content: "", mood: "okay" as keyof typeof MOODS });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.content.trim()) return;
    try {
      await createEntry.mutateAsync(form);
      toast.success("Journal entry saved");
      setForm({ title: "", content: "", mood: "okay" });
      setOpen(false);
    } catch {
      toast.error("Could not save entry");
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Journal</h1>
          <p className="text-sm text-neutral-500">Reflect on your day.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search entries..." className="w-48 pl-8" />
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Entry</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New journal entry</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Title (optional)</Label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Mood</Label>
                  <Select value={form.mood} onValueChange={(v) => setForm({ ...form, mood: v as keyof typeof MOODS })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(MOODS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>What&apos;s on your mind?</Label>
                  <Textarea required rows={6} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createEntry.isPending}>{createEntry.isPending ? "Saving..." : "Save entry"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading && <div className="flex flex-col gap-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>}
      {!isLoading && entries?.length === 0 && <EmptyState icon={BookOpen} title="No entries yet" description="Write your first journal entry." />}
      {!isLoading && entries && entries.length > 0 && (
        <div className="flex flex-col gap-3">
          {entries.map((entry) => (
            <Card key={entry._id}>
              <CardContent className="p-5">
                <div className="mb-2 flex items-start justify-between">
                  <div>
                    <p className="text-xs text-neutral-400">{formatDate(entry.date)}</p>
                    <p className="font-medium">{entry.title || MOODS[entry.mood]}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{MOODS[entry.mood].split(" ")[0]}</span>
                    <button onClick={() => setDeleteId(entry._id)}><Trash2 className="h-4 w-4 text-neutral-400 hover:text-red-600" /></button>
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-sm text-neutral-600 dark:text-neutral-300">{entry.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete entry?" description="This action can't be undone."
        onConfirm={async () => { if (!deleteId) return; await deleteEntry.mutateAsync(deleteId); toast.success("Entry deleted"); }}
      />
    </div>
  );
}
