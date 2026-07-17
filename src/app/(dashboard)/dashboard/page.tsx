"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Flame, Target, StickyNote, BookOpen, Plus, ArrowRight, Timer, GripVertical, Hash, Clock } from "lucide-react";
import confetti from "canvas-confetti";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useHabits, useLogHabit } from "@/hooks/use-habits";
import { useGoals } from "@/hooks/use-goals";
import { useTasks } from "@/hooks/use-tasks";
import { useNotes } from "@/hooks/use-notes";
import { useJournalEntries } from "@/hooks/use-journal";
import { useAnalytics } from "@/hooks/use-analytics";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { IHabit } from "@/models/Habit";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

const triggerConfetti = () => {
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
    colors: ["#22c55e", "#3b82f6", "#f59e0b", "#ec4899", "#a855f7"]
  });
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const { data: habits, isLoading: habitsLoading } = useHabits();
  const { data: goals, isLoading: goalsLoading } = useGoals();
  const { data: tasks, isLoading: tasksLoading } = useTasks();
  const { data: notes } = useNotes();
  const { data: journal } = useJournalEntries();
  const { data: analytics } = useAnalytics();
  const logHabit = useLogHabit();

  const [numericValues, setNumericValues] = useState<Record<string, string>>({});
  const [timeUntilReset, setTimeUntilReset] = useState<string>("");

  const today = new Date().toISOString().slice(0, 10);
  const todayDayIndex = new Date().getDay();

  const activeTasks = (tasks || []).filter((t) => t.status !== "completed" && t.status !== "archived");
  const upcoming = activeTasks.filter((t) => t.deadline).sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime()).slice(0, 5);

  // 1. First, filter habits so ONLY habits scheduled for today are included
  const todayScheduledHabits = (habits || []).filter((h) => {
    if (h.frequency === "custom") {
      return h.customDays?.includes(todayDayIndex);
    }
    return true; // daily, weekly, and monthly are included by default
  });

  // 2. Then, split them into pending and completed based on the filtered list
  const pendingHabits = todayScheduledHabits.filter((h) => !h.isCompletedToday);
  const completedHabits = todayScheduledHabits.filter((h) => h.isCompletedToday);

  // Calculate time until midnight for the reset timer
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const diff = tomorrow.getTime() - now.getTime();

      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      setTimeUntilReset(`${hours}h ${minutes}m`);
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 60000); // Update every minute

    return () => clearInterval(timer);
  }, []);

  const handleToggleBoolean = async (habitId: string, currentStatus: boolean) => {
    if (currentStatus) return; 

    await logHabit.mutateAsync({ habitId, date: today, completed: true });
    
    toast.success("Habit completed! Great job!");
    triggerConfetti();
  };

  const handleLogNumeric = async (habit: IHabit) => {
    const val = Number(numericValues[habit._id]);
    if (!val && !habit.targetValue) return;

    const finalValue = val || habit.targetValue || 1;
    const isCompleted = habit.targetValue ? finalValue >= habit.targetValue : true;

    await logHabit.mutateAsync({ 
      habitId: habit._id, 
      date: today, 
      completed: isCompleted, 
      value: finalValue 
    });
    
    if (isCompleted) {
      toast.success("Habit goal reached!");
      triggerConfetti();
    } else {
      toast.success("Progress logged!");
    }
    
    setNumericValues(prev => {
      const next = { ...prev };
      delete next[habit._id];
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <div className="">
          <div className="flex w-full items-center gap-3 text-sm text-neutral-500">
            <p>
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </p>
            <span className="text-neutral-300">|</span>
            <div className="flex items-center gap-1.5 font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded-full">
              <Clock className="h-3.5 w-3.5" />
              Resets in {timeUntilReset}
            </div>
          </div>
          <h1 className="gradient-text text-2xl font-bold mt-1">
            {greeting()}, {session?.user?.name?.split(" ")[0] || "there"}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm"><Link href="/tasks"><Plus className="h-4 w-4" /> Task</Link></Button>
          <Button asChild variant="outline" size="sm"><Link href="/pomodoro"><Timer className="h-4 w-4" /> Focus</Link></Button>
          <Button asChild size="sm"><Link href="/habits"><Plus className="h-4 w-4" /> Habit</Link></Button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Habit completion", value: `${analytics?.summary.habitCompletionRate ?? 0}%` },
          { label: "Avg. goal progress", value: `${analytics?.summary.avgGoalProgress ?? 0}%` },
          { label: "Active tasks", value: activeTasks.length },
          { label: "Best streak", value: `${Math.max(0, ...(habits?.map((h) => h.longestStreak) || [0]))}d` },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.06, ease: "easeOut" }}
          >
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-neutral-500">{s.label}</p>
                <p className="mt-1 text-2xl font-semibold">{s.value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>Today&apos;s habits</CardTitle>
            <Link href="/habits" className="flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 transition-colors">
              Manage habits <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4">
            {habitsLoading && <Skeleton className="h-24 w-full rounded-xl" />}
            {!habitsLoading && todayScheduledHabits.length === 0 && (
              <div className="flex h-24 items-center justify-center rounded-xl border border-dashed text-sm text-neutral-400">
                No habits scheduled for today.
              </div>
            )}

            <AnimatePresence mode="popLayout">
              {/* PENDING HABITS */}
              {pendingHabits.map((h) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  key={h._id}
                  className="group flex items-center justify-between rounded-xl border border-neutral-200 bg-white p-3 shadow-sm transition-all hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-950"
                >
                  <div className="flex items-center gap-3 w-full">
                    <button className="cursor-grab shrink-0 text-neutral-300 hover:text-neutral-500 active:cursor-grabbing">
                      <GripVertical className="h-4 w-4" />
                    </button>
                    
                    {h.type === "numeric" ? (
                      <div className="flex shrink-0 items-center gap-2 rounded-lg bg-neutral-50 p-1 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                        <Hash className="h-3.5 w-3.5 text-neutral-400 ml-1" />
                        <input 
                          type="number"
                          placeholder={h.targetValue ? `Target: ${h.targetValue}` : "0"}
                          value={numericValues[h._id] || ""}
                          onChange={(e) => setNumericValues({ ...numericValues, [h._id]: e.target.value })}
                          className="w-16 bg-transparent text-sm font-medium outline-none placeholder:text-neutral-300 dark:placeholder:text-neutral-600"
                        />
                        <button 
                          onClick={() => handleLogNumeric(h)}
                          className="flex h-6 w-6 items-center justify-center rounded bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleToggleBoolean(h._id, false)}
                        className="group/check flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-neutral-300 text-transparent transition-colors hover:border-green-500 hover:text-green-500"
                      >
                        <Check className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover/check:opacity-100" strokeWidth={3} />
                      </button>
                    )}

                    <div className="flex flex-col truncate ml-1">
                      <span className="font-medium truncate">{h.title}</span>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-500 truncate mt-0.5">
                        <span className="font-medium text-neutral-700 dark:text-neutral-300">{h.category}</span>
                        {h.description && (
                          <>
                            <span>•</span>
                            <span className="truncate">{h.description}</span>
                          </>
                        )}
                        {h.type === "numeric" && h.targetValue && (
                          <>
                            <span>•</span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium bg-blue-50 dark:bg-blue-900/20 px-1.5 rounded-md">
                              Goal: {h.targetValue} {h.unit}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {h.currentStreak > 0 && (
                    <Badge variant="warning" className="shrink-0">
                      <Flame className="mr-1 h-3 w-3" /> {h.currentStreak}
                    </Badge>
                  )}
                </motion.div>
              ))}

              {/* COMPLETED HABITS (Locked) */}
              {completedHabits.length > 0 && (
                <motion.div layout className="mt-4 border-t border-neutral-100 pt-4 dark:border-neutral-800">
                  <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Completed (Locked until reset)</h4>
                  {completedHabits.map((h) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.2 }}
                      key={h._id}
                      className="group flex items-center justify-between rounded-xl p-2 opacity-50"
                    >
                      <div className="flex items-center gap-3 truncate w-full">
                        <div className="h-4 w-4 shrink-0" />
                        
                        <button 
                          disabled
                          className="flex h-6 w-6 shrink-0 cursor-not-allowed items-center justify-center rounded-full bg-green-500 text-white"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </button>

                        <div className="flex flex-col truncate">
                          <span className="font-medium text-neutral-500 line-through decoration-neutral-400 truncate">
                            {h.title}
                          </span>
                          {(h.description || h.targetValue) && (
                            <span className="text-xs text-neutral-400 truncate mt-0.5 line-through">
                              {h.type === "numeric" ? `Logged Goal: ${h.targetValue} ${h.unit || ""}` : h.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Upcoming deadlines</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            {tasksLoading && <Skeleton className="h-10" />}
            {!tasksLoading && upcoming.length === 0 && <p className="text-sm text-neutral-400">Nothing due soon.</p>}
            {upcoming.map((t) => (
              <div key={t._id} className="flex items-center justify-between text-sm">
                <span className="truncate">{t.title}</span>
                <span className="shrink-0 text-xs text-neutral-400">{formatDate(t.deadline!)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-1.5"><Target className="h-4 w-4" /> Goal progress</CardTitle>
            <Link href="/goals" className="text-xs text-neutral-500">View all</Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {goalsLoading && <Skeleton className="h-10" />}
            {!goalsLoading && goals?.length === 0 && <p className="text-sm text-neutral-400">No goals yet.</p>}
            {goals?.slice(0, 3).map((g) => (
              <div key={g._id}>
                <div className="mb-1 flex justify-between text-xs"><span>{g.title}</span><span>{g.progress}%</span></div>
                <Progress value={g.progress} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-1.5"><StickyNote className="h-4 w-4" /> Recent notes</CardTitle>
            <Link href="/notes" className="text-xs text-neutral-500">View all</Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {notes?.length === 0 && <p className="text-sm text-neutral-400">No notes yet.</p>}
            {notes?.slice(0, 3).map((n) => (
              <div key={n._id} className="text-sm">
                <p className="font-medium">{n.title}</p>
                <p className="truncate text-xs text-neutral-400">{n.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> Recent journal</CardTitle>
            <Link href="/journal" className="text-xs text-neutral-500">View all</Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {journal?.length === 0 && <p className="text-sm text-neutral-400">No entries yet.</p>}
            {journal?.slice(0, 3).map((j) => (
              <div key={j._id} className="text-sm">
                <p className="font-medium">{j.title || formatDate(j.date)}</p>
                <p className="truncate text-xs text-neutral-400">{j.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}