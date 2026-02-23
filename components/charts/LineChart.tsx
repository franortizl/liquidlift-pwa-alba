"use client";

import { useEffect, useRef } from "react";

export type Point = { x: string; y: number };

export function LineChart({ points }: { points: Point[] }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);

    // Empty state
    if (!points || points.length < 2) {
      ctx.globalAlpha = 0.8;
      ctx.font = "14px system-ui";
      ctx.fillText(points?.length === 1 ? `${points[0].x}: ${points[0].y}` : "Sin datos suficientes", 12, 24);
      return;
    }

    const pad = 14;
    const xs = points.map((p) => p.y);
    const minY = Math.min(...xs);
    const maxY = Math.max(...xs);
    const range = Math.max(1e-6, maxY - minY);

    const xStep = (w - pad * 2) / (points.length - 1);

    const yFor = (val: number) => {
      const t = (val - minY) / range;
      return h - pad - t * (h - pad * 2);
    };

    // Grid line
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = "white";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, h - pad);
    ctx.lineTo(w - pad, h - pad);
    ctx.stroke();

    // Line
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((p, i) => {
      const x = pad + i * xStep;
      const y = yFor(p.y);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Points
    ctx.globalAlpha = 1;
    ctx.fillStyle = "white";
    points.forEach((p, i) => {
      const x = pad + i * xStep;
      const y = yFor(p.y);
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Labels (first/last)
    ctx.globalAlpha = 0.7;
    ctx.font = "12px system-ui";
    ctx.fillText(points[0].x, pad, h - 4);
    const lastX = pad + (points.length - 1) * xStep;
    const lastLabel = points[points.length - 1].x;
    const m = ctx.measureText(lastLabel);
    ctx.fillText(lastLabel, Math.max(pad, lastX - m.width), h - 4);

  }, [points]);

  return <canvas ref={ref} className="chart" />;
}
