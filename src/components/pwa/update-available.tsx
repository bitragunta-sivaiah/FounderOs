"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { registerServiceWorker, activateUpdate } from "@/lib/pwa/register-sw";

export function UpdateAvailable() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    registerServiceWorker((reg) => setRegistration(reg));
  }, []);

  return (
    <AnimatePresence>
      {registration && (
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-800 dark:bg-neutral-900 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2"
        >
          <RefreshCw className="h-4 w-4 shrink-0" />
          <p className="flex-1 text-sm">A new version is available.</p>
          <Button size="sm" onClick={() => activateUpdate(registration)}>Update now</Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
