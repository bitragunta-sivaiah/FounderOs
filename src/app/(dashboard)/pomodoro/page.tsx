"use client";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, SkipForward, Bell, BellOff, Coffee, Brain, Palmtree } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Mode = "focus" | "short" | "long";

const MODE_META: Record<Mode, { label: string; icon: typeof Brain; color: string; ring: string }> = {
  focus: { label: "Focus", icon: Brain, color: "text-brand-600 dark:text-brand-400", ring: "#8b5cf6" },
  short: { label: "Short break", icon: Coffee, color: "text-emerald-600 dark:text-emerald-400", ring: "#10b981" },
  long: { label: "Long break", icon: Palmtree, color: "text-blue-600 dark:text-blue-400", ring: "#3b82f6" },
};

const STORAGE_KEY = "founderos-pomodoro";
const RADIUS = 120;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function playChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const notes = [880, 1108.7, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  } catch {
    // Web Audio unsupported — fail silently, visual + toast alert still fires.
  }
}

function loadStored(): { durations: { focus: number; short: number; long: number }; completedFocusCount: number } {
  const fallback = { durations: { focus: 25, short: 5, long: 15 }, completedFocusCount: 0 };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      durations: parsed.durations ?? fallback.durations,
      completedFocusCount: typeof parsed.completedFocusCount === "number" ? parsed.completedFocusCount : 0,
    };
  } catch {
    return fallback;
  }
}

export default function PomodoroPage() {
  const [durations, setDurations] = useState(() => loadStored().durations);
  const [mode, setMode] = useState<Mode>("focus");
  const [secondsLeft, setSecondsLeft] = useState(() => loadStored().durations.focus * 60);
  const [running, setRunning] = useState(false);
  const [completedFocusCount, setCompletedFocusCount] = useState(() => loadStored().completedFocusCount);
  const [notifyEnabled, setNotifyEnabled] = useState(
    () => typeof Notification !== "undefined" && Notification.permission === "granted"
  );
  const endTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ durations, completedFocusCount }));
  }, [durations, completedFocusCount]);

  const totalSeconds = durations[mode] * 60;

  function selectMode(m: Mode) {
    setRunning(false);
    setMode(m);
    setSecondsLeft(durations[m] * 60);
  }

  function updateDuration(m: Mode, value: number) {
    setDurations((d) => ({ ...d, [m]: value }));
    if (m === mode && !running) setSecondsLeft(value * 60);
  }

  const advanceMode = useCallback(() => {
    setMode((prev) => {
      const nextMode: Mode = prev === "focus" ? ((completedFocusCount + 1) % 4 === 0 ? "long" : "short") : "focus";
      if (prev === "focus") setCompletedFocusCount((c) => c + 1);
      setSecondsLeft(durations[nextMode] * 60);
      return nextMode;
    });
  }, [completedFocusCount, durations]);

  const finishSession = useCallback(() => {
    setRunning(false);
    playChime();
    const finishedLabel = MODE_META[mode].label;
    toast.success(`${finishedLabel} session complete!`);
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification("FounderOS Pomodoro", { body: `${finishedLabel} session complete. Time for the next one.` });
    }
    advanceMode();
  }, [mode, advanceMode]);

  useEffect(() => {
    if (!running) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    endTimeRef.current = Date.now() + secondsLeft * 1000;
    const tick = () => {
      if (!endTimeRef.current) return;
      const remainingMs = endTimeRef.current - Date.now();
      const remaining = Math.max(0, Math.round(remainingMs / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        finishSession();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const toggleRunning = () => setRunning((r) => !r);
  const reset = () => {
    setRunning(false);
    setSecondsLeft(durations[mode] * 60);
  };
  const skip = () => {
    setRunning(false);
    advanceMode();
  };

  async function requestNotify() {
    if (typeof Notification === "undefined") {
      toast.error("Notifications aren't supported in this browser");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifyEnabled(perm === "granted");
    if (perm === "granted") toast.success("Notifications enabled");
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const meta = MODE_META[mode];
  const Icon = meta.icon;

  const dayLabel = useMemo(() => new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }), []);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Pomodoro</h1>
          <p className="text-sm text-neutral-500">{dayLabel} · stay in flow, one focused block at a time.</p>
        </div>
        <Button variant="outline" size="icon" onClick={requestNotify} title={notifyEnabled ? "Notifications on" : "Enable notifications"}>
          {notifyEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </Button>
      </div>

      <Card className="relative overflow-hidden">
        <div
          className="bg-blob animate-blob pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full"
          style={{ background: meta.ring }}
          aria-hidden
        />
        <CardContent className="relative flex flex-col items-center gap-6 p-8">
          <div className="flex gap-2 rounded-full bg-neutral-100 p-1 dark:bg-neutral-900">
            {(Object.keys(MODE_META) as Mode[]).map((m) => {
              const ModeIcon = MODE_META[m].icon;
              return (
                <button
                  key={m}
                  onClick={() => selectMode(m)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all",
                    mode === m
                      ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white"
                      : "text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
                  )}
                >
                  <ModeIcon className="h-3.5 w-3.5" /> {MODE_META[m].label}
                </button>
              );
            })}
          </div>

          <div className="relative flex h-72 w-72 items-center justify-center">
            <svg viewBox="0 0 260 260" className="h-full w-full -rotate-90">
              <circle cx="130" cy="130" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="10" className="text-neutral-100 dark:text-neutral-900" />
              <motion.circle
                cx="130"
                cy="130"
                r={RADIUS}
                fill="none"
                stroke={meta.ring}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute flex flex-col items-center gap-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className={cn("flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide", meta.color)}
                >
                  <Icon className="h-3.5 w-3.5" /> {meta.label}
                </motion.div>
              </AnimatePresence>
              <motion.p
                key={`${mm}:${ss}`}
                initial={{ scale: 0.98 }}
                animate={{ scale: 1 }}
                className="gradient-text-static font-mono text-6xl font-bold tabular-nums"
              >
                {mm}:{ss}
              </motion.p>
              <p className="text-xs text-neutral-400">
                Round {completedFocusCount % 4 === 0 && completedFocusCount > 0 ? 4 : (completedFocusCount % 4) + 1}/4
              </p>
            </div>
            {running && (
              <motion.div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ ["--pulse-color" as string]: meta.ring }}
                animate={{ opacity: [0.6, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
              >
                <div className="animate-pulse-ring h-full w-full rounded-full" style={{ ["--pulse-color" as string]: meta.ring }} />
              </motion.div>
            )}
          </div>

         {/* Rebuilt Control Buttons Section */}
          <div className="mt-2 flex items-center justify-center gap-6">
            <Button
              variant="ghost"
              size="icon"
              className="h-12 w-12 rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
              onClick={reset}
              title="Reset"
            >
              <RotateCcw className="h-5 w-5" />
            </Button>
            
            {/* Swapped to a native <button> to bypass shadcn variant conflicts, using meta.ring for perfect dynamic colors */}
            <button
              onClick={toggleRunning}
              style={{ backgroundColor: meta.ring }}
              className="flex h-16 w-24 items-center justify-center rounded-full text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl active:translate-y-0 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-neutral-950"
            >
              {running ? (
                <Pause className="h-7 w-7" />
              ) : (
                <Play className="ml-1 h-7 w-7 fill-white" /> 
              )}
            </button>
            
            <Button
              variant="ghost"
              size="icon"
              className="h-12 w-12 rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
              onClick={skip}
              title="Skip to next"
            >
              <SkipForward className="h-5 w-5" />
            </Button>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <Badge variant="purple">{completedFocusCount} focus session{completedFocusCount === 1 ? "" : "s"} today</Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          {(Object.keys(MODE_META) as Mode[]).map((m) => (
            <div key={m} className="flex flex-col gap-1.5">
              <Label className="flex items-center gap-1.5 text-xs">
                {MODE_META[m].label} <span className="text-neutral-400">(minutes)</span>
              </Label>
              <Input
                type="number"
                min={1}
                max={120}
                value={durations[m]}
                onChange={(e) => {
                  const value = Math.max(1, Math.min(120, Number(e.target.value) || 1));
                  updateDuration(m, value);
                }}
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}