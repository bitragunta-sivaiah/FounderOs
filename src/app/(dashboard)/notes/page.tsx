"use client";
import { useState } from "react";
import { Plus, StickyNote, Trash2, Search, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { useNotes, useCreateNote, useDeleteNote, useUpdateNote } from "@/hooks/use-notes";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function NotesPage() {
  const [search, setSearch] = useState("");
  const { data: notes, isLoading } = useNotes(search);
  const createNote = useCreateNote();
  const deleteNote = useDeleteNote();
  const updateNote = useUpdateNote();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", content: "", folder: "General", tags: "" });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      await createNote.mutateAsync({ ...form, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean) });
      toast.success("Note created");
      setForm({ title: "", content: "", folder: "General", tags: "" });
      setOpen(false);
    } catch {
      toast.error("Could not create note");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Notes</h1>
          <p className="text-sm text-neutral-500">Quick markdown notes, organized by folder.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes..." className="w-48 pl-8" />
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Note</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New note</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Title</Label>
                  <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Content (markdown supported)</Label>
                  <Textarea rows={6} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label>Folder</Label>
                    <Input value={form.folder} onChange={(e) => setForm({ ...form, folder: e.target.value })} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>Tags</Label>
                    <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="ideas, todo" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createNote.isPending}>{createNote.isPending ? "Saving..." : "Save note"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40" />)}</div>}
      {!isLoading && notes?.length === 0 && <EmptyState icon={StickyNote} title="No notes yet" description="Capture your first idea." />}
      {!isLoading && notes && notes.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <Card key={note._id}>
              <CardContent className="p-5">
                <div className="mb-2 flex items-start justify-between">
                  <p className="font-medium">{note.title}</p>
                  <div className="flex items-center gap-1">
                    <button onClick={() => updateNote.mutate({ id: note._id, data: { pinned: !note.pinned } })}>
                      <Pin className={cn("h-3.5 w-3.5", note.pinned ? "fill-neutral-900 text-neutral-900 dark:fill-white dark:text-white" : "text-neutral-400")} />
                    </button>
                    <button onClick={() => setDeleteId(note._id)}><Trash2 className="h-3.5 w-3.5 text-neutral-400 hover:text-red-600" /></button>
                  </div>
                </div>
                <p className="mb-3 text-xs text-neutral-500 line-clamp-4 whitespace-pre-wrap">{note.content || "No content"}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="purple">{note.folder}</Badge>
                  {note.tags.map((t) => <Badge key={t}>{t}</Badge>)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete note?" description="This action can't be undone."
        onConfirm={async () => { if (!deleteId) return; await deleteNote.mutateAsync(deleteId); toast.success("Note deleted"); }}
      />
    </div>
  );
}
