"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { exportAllToCSV, exportBackupJSON, importBackupJSON } from "@/lib/export";

export default function SettingsPage() {
  const settings = useLiveQuery(() => db.settings.get("app"), []);
  const [rest, setRest] = useState(120);

  useEffect(() => {
    if (settings?.defaultRestSec != null) setRest(settings.defaultRestSec);
  }, [settings?.defaultRestSec]);

  async function saveRest() {
    await db.settings.put({ id: "app", ...settings, defaultRestSec: Math.max(0, rest) });
  }

  async function toggle(key: "soundEnabled" | "vibrationEnabled" | "notificationsEnabled" | "rpeEnabled") {
    await db.settings.put({ id: "app", ...settings, [key]: !(settings as any)?.[key] });
  }

  async function requestNotif() {
    if (!("Notification" in window)) {
      alert("Notificaciones no soportadas en este navegador.");
      return;
    }
    const res = await Notification.requestPermission();
    alert(res === "granted" ? "Permiso concedido." : "Permiso denegado.");
  }

  async function doImport() {
    const raw = prompt("Pega aquí el JSON de backup:");
    if (!raw) return;
    try {
      await importBackupJSON(raw);
      alert("Importado.");
    } catch (e) {
      alert("Error importando.");
    }
  }

  return (
    <div className="page">
      <div className="pageHeader">
        <h1 className="title">Ajustes</h1>
      </div>

      <Card>
        <div className="label">Descanso por defecto</div>
        <div className="rowGap">
          <Input inputMode="numeric" value={String(rest)} onChange={(e) => setRest(Number(e.target.value || 0))} />
          <Button size="lg" onClick={saveRest}>Guardar</Button>
        </div>
        <div className="muted">Por serie. En una rutina puedes sobreescribir por ejercicio.</div>
      </Card>

      <Card>
        <div className="rowBetween">
          <div>
            <div className="label">RPE</div>
            <div className="muted">Mostrar campo opcional.</div>
          </div>
          <Button variant="ghost" onClick={() => toggle("rpeEnabled")}>{settings?.rpeEnabled ? "ON" : "OFF"}</Button>
        </div>
      </Card>

      <Card>
        <div className="rowBetween">
          <div>
            <div className="label">Sonido</div>
            <div className="muted">Beep al terminar el descanso.</div>
          </div>
          <Button variant="ghost" onClick={() => toggle("soundEnabled")}>{settings?.soundEnabled ? "ON" : "OFF"}</Button>
        </div>
        <div className="rowBetween">
          <div>
            <div className="label">Vibración</div>
            <div className="muted">Haptics si el dispositivo lo permite.</div>
          </div>
          <Button variant="ghost" onClick={() => toggle("vibrationEnabled")}>{settings?.vibrationEnabled ? "ON" : "OFF"}</Button>
        </div>
      </Card>

      <Card>
        <div className="rowBetween">
          <div>
            <div className="label">Notificaciones</div>
            <div className="muted">Mejor esfuerzo (iOS PWA requiere permiso).</div>
          </div>
          <div className="rowWrap">
            <Button variant="ghost" onClick={requestNotif}>Permiso</Button>
            <Button variant="ghost" onClick={() => toggle("notificationsEnabled")}>{settings?.notificationsEnabled ? "ON" : "OFF"}</Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="label">Export / Backup</div>
        <div className="rowWrap">
          <Button onClick={exportAllToCSV} size="lg">Export CSV</Button>
          <Button variant="ghost" onClick={exportBackupJSON}>Backup JSON</Button>
          <Button variant="ghost" onClick={doImport}>Import JSON</Button>
        </div>
        <div className="muted">CSV se abre en Excel/Sheets. JSON sirve para backup manual.</div>
      </Card>

      <Card>
        <div className="label">Privacidad</div>
        <div className="muted">No hay cuenta, no hay tracking, todo queda en el dispositivo salvo que exportes.</div>
      </Card>
    </div>
  );
}
