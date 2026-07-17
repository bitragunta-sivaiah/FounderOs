"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { WifiOff, Wifi } from "lucide-react";
import { useOnlineStatus } from "@/hooks/use-online-status";

export function NetworkBanner() {
  const { isOnline, wasOffline, clearWasOffline } = useOnlineStatus();
  const [showBackOnline, setShowBackOnline] = useState(false);

  useEffect(() => {
    if (isOnline && wasOffline) {
      // Reacting to a connectivity transition, not deriving from props/state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowBackOnline(true);
      const timer = setTimeout(() => {
        setShowBackOnline(false);
        clearWasOffline();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline, clearWasOffline]);

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          key="offline"
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-neutral-900 py-2 text-sm text-white dark:bg-neutral-100 dark:text-neutral-900"
        >
          <WifiOff className="h-4 w-4" />
          You&apos;re offline — changes are saved locally and will sync later.
        </motion.div>
      )}
      {isOnline && showBackOnline && (
        <motion.div
          key="online"
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-emerald-600 py-2 text-sm text-white"
        >
          <Wifi className="h-4 w-4" />
          Back online — syncing your changes.
        </motion.div>
      )}
    </AnimatePresence>
  );
}
