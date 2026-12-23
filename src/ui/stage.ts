export const STAGE = { w: 1280, h: 720 };

/** Keep the fixed stage as large as the window allows. */
export function fitStage(stage: HTMLElement) {
  const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / STAGE.w, innerHeight / STAGE.h)})`; };
  addEventListener('resize', fit);
  fit();
}
/** Screen position -> stage pixels. */
export function toStage(stage: HTMLElement, clientX: number, clientY: number) {
  const r = stage.getBoundingClientRect(), k = STAGE.w / r.width;
  return { x: (clientX - r.left) * k, y: (clientY - r.top) * k };
}
