"use client";
import { useState } from "react";
import { Plus, Target, Trash2, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useGoals, useCreateGoal, useDeleteGoal, useMilestones, useCreateMilestone, useToggleMilestone, useDeleteMilestone } from "@/hooks/use-goals";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { IGoal } from "@/models/Goal";

const PRIORITY_VARIANT = { low: "info", medium: "warning", high: "danger" } as const;
const STATUS_LABEL: Record<string, string> = { not_started: "Not started", in_progress: "In progress", completed: "Completed", on_hold: "On hold" };

function GoalCard({ goal, onDelete }: { goal: IGoal; onDelete: () => void }) {
  const { data: milestones } = useMilestones(goal._id);
  const createMilestone = useCreateMilestone();
  const toggleMilestone = useToggleMilestone();
  const deleteMilestone = useDeleteMilestone();
  const [newMilestone, setNewMilestone] = useState("");

  return (
    <Card>
      <CardContent className="p-5">
        <div className="mb-2 flex items-start justify-between">
          <div>
            <p className="font-medium">{goal.title}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge variant="purple">{goal.category}</Badge>
              <Badge variant={PRIORITY_VARIANT[goal.priority]}>{goal.priority}</Badge>
              <Badge>{STATUS_LABEL[goal.status]}</Badge>
              {goal.targetDate && <span className="text-xs text-neutral-400">Due {formatDate(goal.targetDate)}</span>}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onDelete} className="text-red-600"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {goal.description && <p className="mb-3 text-xs text-neutral-500">{goal.description}</p>}
        <div className="mb-3">
          <div className="mb-1 flex justify-between text-xs text-neutral-500"><span>Progress</span><span>{goal.progress}%</span></div>
          <Progress value={goal.progress} />
        </div>
        <div className="flex flex-col gap-1.5">
          {milestones?.map((m) => (
            <div key={m._id} className="flex items-center gap-2 group">
              <Checkbox checked={m.completed} onCheckedChange={(v) => toggleMilestone.mutate({ id: m._id, completed: !!v, goalId: goal._id })} />
              <span className={`flex-1 text-sm ${m.completed ? "text-neutral-400 line-through" : ""}`}>{m.title}</span>
              <button onClick={() => deleteMilestone.mutate({ id: m._id, goalId: goal._id })} className="opacity-0 group-hover:opacity-100">
                <Trash2 className="h-3.5 w-3.5 text-neutral-400" />
              </button>
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newMilestone.trim()) return;
            createMilestone.mutate({ goalId: goal._id, title: newMilestone });
            setNewMilestone("");
          }}
          className="mt-2 flex gap-2"
        >
          <Input value={newMilestone} onChange={(e) => setNewMilestone(e.target.value)} placeholder="Add milestone..." className="h-8 text-xs" />
          <Button size="sm" type="submit" variant="outline">Add</Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function GoalsPage() {
  const { data: goals, isLoading } = useGoals();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", category: "Personal", targetDate: "", priority: "medium" as const });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      await createGoal.mutateAsync(form as never);
      toast.success("Goal created");
      setForm({ title: "", description: "", category: "Personal", targetDate: "", priority: "medium" });
      setOpen(false);
    } catch {
      toast.error("Could not create goal");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Goals</h1>
          <p className="text-sm text-neutral-500">Track what matters, milestone by milestone.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Goal</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create goal</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Title</Label>
                <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Launch MVP" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Category</Label>
                  <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Priority</Label>
                  <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as typeof form.priority })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Target date</Label>
                  <Input type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createGoal.isPending}>{createGoal.isPending ? "Creating..." : "Create goal"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && <div className="grid gap-4 sm:grid-cols-2">{[...Array(2)].map((_, i) => <Skeleton key={i} className="h-52" />)}</div>}
      {!isLoading && goals?.length === 0 && <EmptyState icon={Target} title="No goals yet" description="Set your first goal and break it into milestones." />}
      {!isLoading && goals && goals.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {goals.map((goal) => <GoalCard key={goal._id} goal={goal} onDelete={() => setDeleteId(goal._id)} />)}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete goal?"
        description="This removes the goal and all its milestones."
        onConfirm={async () => {
          if (!deleteId) return;
          await deleteGoal.mutateAsync(deleteId);
          toast.success("Goal deleted");
        }}
      />
    </div>
  );
}
