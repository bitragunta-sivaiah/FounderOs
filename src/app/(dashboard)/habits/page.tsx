"use client";
import { useState, useMemo } from "react";
import { Plus, Repeat, Trash2, Flame, MoreVertical, Check, CalendarDays, CalendarX2 } from "lucide-react";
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
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useHabits, useCreateHabit, useDeleteHabit, useLogHabit } from "@/hooks/use-habits";
import { toast } from "sonner";
import { IHabit } from "@/models/Habit";
import confetti from "canvas-confetti";

const CATEGORIES = ["Health", "Learning", "Business", "Personal"];

// 0 = Sunday, 1 = Monday, etc. (Matches JavaScript Date.getDay())
const DAYS_OF_WEEK = [
  { label: "S", value: 0 },
  { label: "M", value: 1 },
  { label: "T", value: 2 },
  { label: "W", value: 3 },
  { label: "T", value: 4 },
  { label: "F", value: 5 },
  { label: "S", value: 6 },
];

export default function HabitsPage() {
  const { data: rawData, isLoading } = useHabits();
  const createHabit = useCreateHabit();
  const deleteHabit = useDeleteHabit();
  const logHabit = useLogHabit();
  
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  const [form, setForm] = useState<{
    title: string;
    description: string;
    category: string;
    type: "boolean" | "numeric";
    frequency: "daily" | "weekly" | "monthly" | "custom";
    targetValue: number;
    unit: string;
    customDays: number[];
  }>({ 
    title: "", 
    description: "", 
    category: "Personal", 
    type: "boolean", 
    frequency: "daily", 
    targetValue: 1, 
    unit: "",
    customDays: []
  });

  const today = new Date().toISOString().slice(0, 10);
  // Get today's day index (0-6) to check against custom schedules
  const todayDayIndex = new Date().getDay();

  const habits = useMemo<IHabit[]>(() => {
    if (!rawData) return [];
    if (Array.isArray(rawData)) return rawData;
    return (rawData as any).data || [];
  }, [rawData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    
    if (form.frequency === "custom" && form.customDays.length === 0) {
      toast.error("Please select at least one day for custom frequency.");
      return;
    }

    try {
      await createHabit.mutateAsync(form);
      toast.success("Habit created");
      setForm({ title: "", description: "", category: "Personal", type: "boolean", frequency: "daily", targetValue: 1, unit: "", customDays: [] });
      setOpen(false);
    } catch {
      toast.error("Could not create habit");
    }
  }

  const toggleDay = (dayValue: number) => {
    setForm(prev => ({
      ...prev,
      customDays: prev.customDays.includes(dayValue)
        ? prev.customDays.filter(d => d !== dayValue)
        : [...prev.customDays, dayValue]
    }));
  };

  async function toggleToday(habit: IHabit) {
    if (habit.isCompletedToday === true) return; 

    try {
      const value = habit.type === "numeric" ? habit.targetValue : undefined;
      await logHabit.mutateAsync({ habitId: habit._id, date: today, completed: true, value });
      toast.success("Marked done");
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#22c55e", "#3b82f6", "#f59e0b", "#ec4899", "#a855f7"]
      });
    } catch {
      toast.error("Failed to update");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Habits</h1>
          <p className="text-sm text-neutral-500">Build consistency, one day at a time.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" /> New Habit</Button>
          </DialogTrigger>
          
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Create habit</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              
              <div className="flex flex-col gap-1.5">
                <Label>Title</Label>
                <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Read for 20 minutes" />
              </div>
              
              <div className="flex flex-col gap-1.5">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional context or motivation..." />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <Label>Frequency</Label>
                  <Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v as typeof form.frequency, customDays: [] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="custom">Custom Days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.frequency === "custom" && (
                <div className="flex flex-col gap-2 rounded-lg border p-3 bg-neutral-50 dark:bg-neutral-900/50 dark:border-neutral-800">
                  <Label className="text-xs text-neutral-500 flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" /> Select active days
                  </Label>
                  <div className="flex justify-between gap-1">
                    {DAYS_OF_WEEK.map((day) => {
                      const isSelected = form.customDays.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => toggleDay(day.value)}
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                            isSelected 
                              ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" 
                              : "bg-white text-neutral-500 border border-neutral-200 hover:border-neutral-300 dark:bg-neutral-950 dark:border-neutral-800 dark:hover:border-neutral-700"
                          }`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Tracking Type</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as "boolean" | "numeric" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="boolean">Yes / No</SelectItem>
                      <SelectItem value="numeric">Numeric Goal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {form.type === "numeric" && (
                  <div className="flex flex-col gap-1.5">
                    <Label>Target & Unit</Label>
                    <div className="flex gap-2">
                      <Input type="number" min={1} required className="w-16 px-2 text-center" value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })} />
                      <Input required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="pages, km, etc." />
                    </div>
                  </div>
                )}
              </div>
              
              <DialogFooter className="mt-4">
                <Button type="submit" disabled={createHabit.isPending}>{createHabit.isPending ? "Creating..." : "Create habit"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      )}

      {!isLoading && habits.length === 0 && (
        <EmptyState icon={Repeat} title="No habits yet" description="Create your first habit to start tracking streaks." />
      )}

      {!isLoading && habits.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {habits.map((habit) => {
            const isDone = habit.isCompletedToday === true;
            
            // 👈 NEW LOGIC: Check if it's scheduled for today
            const isScheduledToday = habit.frequency === "custom" 
              ? habit.customDays?.includes(todayDayIndex) 
              : true; // daily, weekly, and monthly are always actionable

            return (
              <Card 
                key={habit._id} 
                className={`transition-all ${isDone ? "bg-neutral-50 dark:bg-neutral-900 border-green-200 dark:border-green-900" : ""} ${!isScheduledToday ? "opacity-60 grayscale-[0.3]" : ""}`}
              >
                <CardContent className="p-5">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="pr-4">
                      <p className={`font-medium break-words ${isDone ? 'line-through text-neutral-500' : ''}`}>
                        {habit.title}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="purple">{habit.category}</Badge>
                        <Badge variant="default" className="capitalize text-[10px]">{habit.frequency}</Badge>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="-mr-2 shrink-0"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDeleteId(habit._id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  
                  {habit.description && <p className="mb-3 text-xs text-neutral-500 line-clamp-2">{habit.description}</p>}
                  
                  <div className="mb-4 flex items-center gap-3 text-sm">
                    <span className="flex items-center gap-1 text-orange-500"><Flame className="h-4 w-4" /> {habit.currentStreak}d streak</span>
                    <span className="text-neutral-400">·</span>
                    <span className="text-neutral-500">best {habit.longestStreak}d</span>
                  </div>
                  
                  {/* 👈 DYNAMIC BUTTON STATE */}
                  <Button 
                    size="sm" 
                    variant="subtle" 
                    className={
                      !isScheduledToday 
                        ? "w-full bg-neutral-100 text-neutral-400 dark:bg-neutral-900/50 dark:text-neutral-600 disabled:opacity-100 cursor-not-allowed"
                        : isDone 
                          ? "w-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-500 disabled:opacity-100 cursor-not-allowed" 
                          : "w-full hover:bg-neutral-200 dark:hover:bg-neutral-800"
                    }
                    onClick={() => toggleToday(habit)}
                    disabled={isDone || !isScheduledToday}
                  >
                    {!isScheduledToday ? (
                      <>
                        <CalendarX2 className="h-4 w-4" /> Not scheduled today
                      </>
                    ) : isDone ? (
                      <>
                        <Check className="h-4 w-4" /> Completed today
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" /> Mark done today
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete habit?"
        description="This will permanently delete the habit and its history."
        onConfirm={async () => {
          if (!deleteId) return;
          await deleteHabit.mutateAsync(deleteId);
          toast.success("Habit deleted");
        }}
      />
    </div>
  );
}