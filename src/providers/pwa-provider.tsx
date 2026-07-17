"use client";
import { ReactNode } from "react";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { UpdateAvailable } from "@/components/pwa/update-available";

export function PWAProvider({ children }: { children: ReactNode }) {
  return (
    <>
      <UpdateAvailable />
      {children}
      <InstallPrompt />
    </>
  );
}
