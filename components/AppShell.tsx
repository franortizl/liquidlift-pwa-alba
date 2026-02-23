"use client";

import { useEffect } from "react";
import { BottomNav } from "@/components/BottomNav";
import { registerSW } from "@/lib/pwa";
import { attachPRListener } from "@/lib/pr";
import { seedIfEmpty } from "@/lib/seed";

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    seedIfEmpty();
    attachPRListener();
    registerSW();
  }, []);

  return (
    <div className="app">
      <main className="main">{children}</main>
      <BottomNav />
    </div>
  );
}
