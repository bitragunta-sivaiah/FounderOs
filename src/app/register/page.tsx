"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!data.success) {
      toast.error(data.error || "Registration failed");
      setLoading(false);
      return;
    }
    const signInRes = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    setLoading(false);
    if (signInRes?.error) {
      toast.error("Account created, please sign in");
      router.push("/login");
    } else {
      toast.success("Account created");
      router.push("/dashboard");
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-50 px-4 dark:bg-neutral-950">
      <div className="bg-grid absolute inset-0 text-neutral-400 dark:text-neutral-700" />
      <div className="bg-blob animate-blob absolute -right-20 top-10 h-80 w-80 rounded-full bg-indigo-400" />
      <div className="bg-blob animate-blob absolute left-0 bottom-0 h-96 w-96 rounded-full bg-brand-400 [animation-delay:5s]" />
      <div className="bg-blob animate-blob absolute left-1/3 top-1/2 h-72 w-72 rounded-full bg-pink-400 [animation-delay:10s]" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="glass relative w-full max-w-sm rounded-2xl p-8 shadow-xl"
      >
        <div className="mb-6 flex flex-col items-center gap-2">
          <motion.div
            initial={{ scale: 0.8, rotate: 8 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 14 }}
            className="animate-float flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-500 text-white shadow-lg shadow-brand-500/30"
          >
            <Sparkles className="h-5 w-5" />
          </motion.div>
          <h1 className="gradient-text text-xl font-bold">Create your workspace</h1>
          <p className="text-sm text-neutral-500">Start managing your goals in minutes</p>
        </div>

        <Button variant="outline" className="w-full" onClick={() => signIn("google", { callbackUrl: "/dashboard" })}>
          Continue with Google
        </Button>

        <div className="my-4 flex items-center gap-2 text-xs text-neutral-400">
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" /> OR <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ada Lovelace" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" />
          </div>
          <Button type="submit" disabled={loading} className="mt-2 w-full">
            {loading ? "Creating..." : "Create account"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-neutral-500">
          Already have an account? <Link href="/login" className="font-medium text-neutral-900 dark:text-neutral-100">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
