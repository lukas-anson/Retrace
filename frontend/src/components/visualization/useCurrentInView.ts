import { useEffect, useRef } from 'react';

/** Keeps the current node or cell in view when the drawing is too big to fit. */
export function useCurrentInView(index: number) {
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const current = canvas?.querySelector('[data-mark="current"], [data-mark="bug"]')?.getBoundingClientRect();
    if (!canvas || !current) return;
    const view = canvas.getBoundingClientRect();
    const isVisible =
      current.left >= view.left &&
      current.right <= view.right &&
      current.top >= view.top &&
      current.bottom <= view.bottom;
    if (isVisible) return;
    canvas.scrollLeft += current.left + current.width / 2 - (view.left + view.width / 2);
    canvas.scrollTop += current.top + current.height / 2 - (view.top + view.height / 2);
  }, [index]);

  return canvasRef;
}
