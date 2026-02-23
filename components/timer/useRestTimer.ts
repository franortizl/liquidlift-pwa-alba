"use client";

import { useEffect, useRef, useState } from "react";
import { db } from "@/lib/db";
import { beep } from "@/lib/sound";
import { showRestDoneNotification } from "@/lib/pwa";

export type RestTimerState = {
  visible: boolean;
  remainingSec: number;
  paused: boolean;
  togglePause: () => void;
  skip: () => void;
  addSeconds: (s: number) => void;
};

type SettingsLike = { defaultRestSec?: number; soundEnabled?: boolean; vibrationEnabled?: boolean; notificationsEnabled?: boolean } | undefined;

let globalEndAt: number | null = null;
let globalPaused = false;
let globalPausedAt: number | null = null;

export function startRest(durationSec: number, settings: SettingsLike) {
  const now = Date.now();
  globalPaused = false;
  globalPausedAt = null;
  globalEndAt = now + durationSec * 1000;

  // Persist "soft state" so it survives navigation
  db.settings.put({
    id: "timer",
    endAt: globalEndAt,
    paused: false,
    pausedAt: null,
  } as any).catch(() => {});
}

export function useRestTimer(): RestTimerState {
  const [visible, setVisible] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);
  const [paused, setPaused] = useState(false);

  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      const t: any = await db.settings.get("timer");
      if (t?.endAt) {
        globalEndAt = t.endAt;
        globalPaused = !!t.paused;
        globalPausedAt = t.pausedAt ?? null;
        setPaused(globalPaused);
        setVisible(true);
      }
    })();
  }, []);

  useEffect(() => {
    function tick() {
      if (!globalEndAt) {
        setVisible(false);
        setRemainingSec(0);
        return;
      }
      if (globalPaused && globalPausedAt) {
        const ms = Math.max(0, globalEndAt - globalPausedAt);
        setRemainingSec(Math.ceil(ms / 1000));
        setVisible(true);
        return;
      }
      const ms = globalEndAt - Date.now();
      const sec = Math.max(0, Math.ceil(ms / 1000));
      setRemainingSec(sec);
      setVisible(true);
      if (sec <= 0) {
        done();
      }
    }

    async function done() {
      if (!globalEndAt) return;
      globalEndAt = null;
      globalPaused = false;
      globalPausedAt = null;
      setVisible(false);
      setPaused(false);
      setRemainingSec(0);
      await db.settings.delete("timer").catch(() => {});

      const app: any = await db.settings.get("app");
      if (app?.vibrationEnabled && "vibrate" in navigator) {
        try { (navigator as any).vibrate([80, 60, 120]); } catch {}
      }
      if (app?.soundEnabled) {
        try { await beep(); } catch {}
      }
      if (app?.notificationsEnabled) {
        try { await showRestDoneNotification(); } catch {}
      }
    }

    tick();
    tickRef.current = window.setInterval(tick, 250);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
      tickRef.current = null;
    };
  }, []);

  async function persistTimerState() {
    if (!globalEndAt) return;
    await db.settings.put({
      id: "timer",
      endAt: globalEndAt,
      paused: globalPaused,
      pausedAt: globalPausedAt,
    } as any).catch(() => {});
  }

  const togglePause = async () => {
    if (!globalEndAt) return;
    if (!globalPaused) {
      globalPaused = true;
      globalPausedAt = Date.now();
      setPaused(true);
    } else {
      globalPaused = false;
      if (globalPausedAt) {
        // extend endAt by paused duration
        const pauseMs = Date.now() - globalPausedAt;
        globalEndAt = globalEndAt + pauseMs;
      }
      globalPausedAt = null;
      setPaused(false);
    }
    await persistTimerState();
  };

  const skip = async () => {
    globalEndAt = null;
    globalPaused = false;
    globalPausedAt = null;
    setVisible(false);
    setPaused(false);
    setRemainingSec(0);
    await db.settings.delete("timer").catch(() => {});
  };

  const addSeconds = async (s: number) => {
    if (!globalEndAt) return;
    globalEndAt = globalEndAt + s * 1000;
    await persistTimerState();
  };

  return { visible, remainingSec, paused, togglePause, skip, addSeconds };
}
