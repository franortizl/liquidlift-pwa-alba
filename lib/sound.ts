export async function beep(): Promise<void> {
  // Simple WebAudio beep (no external files)
  const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.value = 880;
  g.gain.value = 0.03;
  o.connect(g);
  g.connect(ctx.destination);
  o.start();
  await new Promise((r) => setTimeout(r, 180));
  o.stop();
  ctx.close();
}
