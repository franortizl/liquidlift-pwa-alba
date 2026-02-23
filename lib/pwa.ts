export function registerSW() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

export async function showRestDoneNotification() {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  if (!("serviceWorker" in navigator)) return;

  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return;

  // Best-effort: show notification even if app is backgrounded.
  reg.showNotification("Descanso terminado", {
    body: "¡Dale a la siguiente serie!",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: "rest-done",
    renotify: true,
  } as any);
}
