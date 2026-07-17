import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 text-center">
      <p className="text-4xl font-bold">404</p>
      <p className="text-neutral-500">This page doesn&apos;t exist.</p>
      <Button asChild><Link href="/dashboard">Back to Dashboard</Link></Button>
    </div>
  );
}
