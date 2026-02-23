"use client";

import React, { useEffect } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modalBackdrop" role="dialog" aria-modal="true">
      <div className="modalWrap">
        <Card className="modalCard">
          <div className="modalHeader">
            <div className="label">{title}</div>
            <Button variant="ghost" onClick={onClose}>Cerrar</Button>
          </div>
          <div>{children}</div>
        </Card>
      </div>
    </div>
  );
}
