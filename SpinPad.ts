export function showSpin(side: number, top: number) {
  const dot = document.querySelector<HTMLElement>('#spin i');
  if (dot) { dot.style.left = `${50 + side * 40}%`; dot.style.top = `${50 - top * 40}%`; }
}
export function bindSpinPad(root: HTMLElement, set: (side: number, top: number) => void) {
  const move = (e: PointerEvent) => {
    const pad = (e.target as HTMLElement).closest<HTMLElement>('#spin');
    if (!pad || (e.type === 'pointermove' && !e.buttons)) return;
    if (e.type === 'pointerdown') pad.setPointerCapture(e.pointerId);
    const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2;
    const k = Math.max(1, Math.hypot(x, y)); set(x / k, y / k); showSpin(x / k, y / k);
  };
  root.addEventListener('pointerdown', move); root.addEventListener('pointermove', move);
}
