'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEventHandler } from 'react';

type Position = { x: number; y: number };

export function useGraphicDrag(): {
  position: Position;
  onPointerDown: PointerEventHandler<HTMLElement>;
  reset: () => void;
} {
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });
  const positionRef = useRef(position);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const reset = useCallback(() => {
    stopRef.current?.();
    positionRef.current = { x: 0, y: 0 };
    setPosition(positionRef.current);
  }, []);

  const onPointerDown = useCallback<PointerEventHandler<HTMLElement>>((event) => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0) || stopRef.current) return;

    const element = event.currentTarget;
    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    const startPosition = positionRef.current;

    const move = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      const next = {
        x: startPosition.x + moveEvent.clientX - startX,
        y: startPosition.y + moveEvent.clientY - startY,
      };
      positionRef.current = next;
      setPosition(next);
    };

    const finish = (endEvent: PointerEvent) => {
      if (endEvent.pointerId === pointerId) stop();
    };

    const stop = () => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', finish);
      element.removeEventListener('pointercancel', finish);
      element.removeEventListener('lostpointercapture', finish);
      stopRef.current = null;
      if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
    };

    element.setPointerCapture(pointerId);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', finish);
    element.addEventListener('pointercancel', finish);
    element.addEventListener('lostpointercapture', finish);
    stopRef.current = stop;
  }, []);

  return { position, onPointerDown, reset };
}
