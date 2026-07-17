"use client";
import { useMemo, useState } from "react";
import { Plus, CheckSquare, Trash2, MoreVertical, Search, ArrowRight } from "lucide-react";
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
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from "@/hooks/use-tasks";
import { formatDate, cn } from "@/lib/utils";
import { toast } from "sonner";
import { ITask } from "@/models/Task";

const PRIORITY_VARIANT = { low: "info", medium: "warning", high: "danger", urgent: "danger" } as const;
const COLUMNS: { key: ITask["status"]; label: string }[] = [
  { key: "todo", label: "To Do" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
  { key: "archived", label: "Archived" },
];

export default function TasksPage() {
  const { data: tasks, isLoading } = useTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [view, setView] = useState("kanban");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ title: "", description: "", priority: "medium" as const, deadline: "", tags: "" });

  const filtered = useMemo(
    () => (tasks || []).filter((t) => t.title.toLowerCase().includes(search.toLowerCase())),
    [tasks, search]
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      await createTask.mutateAsync({
        title: form.title,
        description: form.description,
        priority: form.priority,
        deadline: (form.deadline || undefined) as never,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
      toast.success("Task created");
      setForm({ title: "", description: "", priority: "medium", deadline: "", tags: "" });
      setOpen(false);
    } catch {
      toast.error("Could not create task");
    }
  }

  function moveTask(task: ITask, status: ITask["status"]) {
    updateTask.mutate({ id: task._id, data: { status } });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Tasks</h1>
          <p className="text-sm text-neutral-500">Your professional task manager.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..." className="w-52 pl-8" />
          </div>
          <Tabs value={view} onValueChange={setView}>
            <TabsList>
              <TabsTrigger value="kanban">Kanban</TabsTrigger>
              <TabsTrigger value="list">List</TabsTrigger>
            </TabsList>
          </Tabs>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Task</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create task</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Title</Label>
                  <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ship landing page" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label>Priority</Label>
                    <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as typeof form.priority })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>Deadline</Label>
                    <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Tags (comma separated)</Label>
                  <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="design, frontend" />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createTask.isPending}>{createTask.isPending ? "Creating..." : "Create task"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading && <div className="grid grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-64" />)}</div>}

      {!isLoading && filtered.length === 0 && (
        <EmptyState icon={CheckSquare} title="No tasks found" description="Create a task to get moving." />
      )}

      {!isLoading && filtered.length > 0 && view === "kanban" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {COLUMNS.map((col) => (
            <div key={col.key} className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{col.label}</span>
                <Badge>{filtered.filter((t) => t.status === col.key).length}</Badge>
              </div>
              <div className="flex flex-col gap-2">
                {filtered.filter((t) => t.status === col.key).map((task) => (
                  <Card key={task._id}>
                    <CardContent className="p-3.5">
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <p className="text-sm font-medium">{task.title}</p>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-6 w-6 shrink-0"><MoreVertical className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {COLUMNS.filter((c) => c.key !== col.key).map((c) => (
                              <DropdownMenuItem key={c.key} onClick={() => moveTask(task, c.key)}>
                                <ArrowRight className="h-3.5 w-3.5" /> Move to {c.label}
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuItem onClick={() => setDeleteId(task._id)} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={PRIORITY_VARIANT[task.priority]}>{task.priority}</Badge>
                        {task.deadline && <span className="text-xs text-neutral-400">{formatDate(task.deadline)}</span>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && filtered.length > 0 && view === "list" && (
        <div className="flex flex-col gap-2">
          {filtered.map((task) => (
            <Card key={task._id}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className={cn("text-sm font-medium", task.status === "completed" && "text-neutral-400 line-through")}>{task.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant={PRIORITY_VARIANT[task.priority]}>{task.priority}</Badge>
                    <Badge>{task.status.replace("_", " ")}</Badge>
                    {task.deadline && <span className="text-xs text-neutral-400">Due {formatDate(task.deadline)}</span>}
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {COLUMNS.map((c) => (
                      <DropdownMenuItem key={c.key} onClick={() => moveTask(task, c.key)}>Move to {c.label}</DropdownMenuItem>
                    ))}
                    <DropdownMenuItem onClick={() => setDeleteId(task._id)} className="text-red-600"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete task?"
        description="This action can't be undone."
        onConfirm={async () => {
          if (!deleteId) return;
          await deleteTask.mutateAsync(deleteId);
          toast.success("Task deleted");
        }}
      />
    </div>
  );
}
