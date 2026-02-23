"use client";

import { Button } from "@/components/ui/Button";
import type { RestTimerState } from "@/components/timer/useRestTimer";
import { mmss } from "@/lib/time";

export function TimerPill({ state }: { state: RestTimerState }) {
  if (!state.visible) return null;

  return (
    <div className="timerPill glass" role="status" aria-live="polite">
      <div className="timerLeft">
        <div className="timerTitle">Descanso</div>
        <div className="timerTime">{mmss(state.remainingSec)}</div>
      </div>
      <div className="timerBtns">
        <Button size="sm" variant="ghost" onClick={state.togglePause}>
          {state.paused ? "Reanudar" : "Pausar"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => state.addSeconds(15)}>+15</Button>
        <Button size="sm" variant="ghost" onClick={() => state.addSeconds(30)}>+30</Button>
        <Button size="sm" onClick={state.skip}>Saltar</Button>
      </div>
    </div>
  );
}
