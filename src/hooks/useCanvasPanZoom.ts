import { useCallback, useEffect, useRef, useState } from 'react';

const MIN_ZOOM = 0.02;
const MAX_ZOOM = 8;

export function useCanvasPanZoom(options?: { minZoom?: number; maxZoom?: number; panMode?: boolean }) {
  const minZoom = options?.minZoom ?? MIN_ZOOM;
  const maxZoom = options?.maxZoom ?? MAX_ZOOM;
  const panMode = options?.panMode ?? false;

  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const zoomTo = useCallback(
    (nextZoom: number, anchorX?: number, anchorY?: number) => {
      setZoom((prev) => {
        const clamped = Math.max(minZoom, Math.min(maxZoom, nextZoom));
        if (anchorX !== undefined && anchorY !== undefined) {
          setPanX((px) => anchorX - (anchorX - px) * (clamped / prev));
          setPanY((py) => anchorY - (anchorY - py) * (clamped / prev));
        }
        return clamped;
      });
    },
    [minZoom, maxZoom],
  );

  const zoomIn = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    zoomTo(zoomRef.current * 1.2, rect.width / 2, rect.height / 2);
  }, [zoomTo]);

  const zoomOut = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    zoomTo(zoomRef.current / 1.2, rect.width / 2, rect.height / 2);
  }, [zoomTo]);

  const resetView = useCallback(() => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
  }, []);

  const fitToView = useCallback(
    (contentWidth: number, contentHeight: number) => {
      const el = containerRef.current;
      if (!el || contentWidth <= 0 || contentHeight <= 0) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const padding = 32;
      const fitScale = Math.min(
        (rect.width - padding) / contentWidth,
        (rect.height - padding) / contentHeight,
      );
      const scale = Math.max(minZoom, Math.min(fitScale, 1));
      setZoom(scale);
      setPanX((rect.width - contentWidth * scale) / 2);
      setPanY((rect.height - contentHeight * scale) / 2);
    },
    [minZoom],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      setSpacePressed(true);
      e.preventDefault();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
        setIsPanning(false);
      }
    };
    const handleBlur = () => {
      setSpacePressed(false);
      setIsPanning(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const anchorX = e.clientX - rect.left;
      const anchorY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const prev = zoomRef.current;
      const clamped = Math.max(minZoom, Math.min(maxZoom, prev * factor));
      setZoom(clamped);
      setPanX((px) => anchorX - (anchorX - px) * (clamped / prev));
      setPanY((py) => anchorY - (anchorY - py) * (clamped / prev));
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [minZoom, maxZoom]);

  const canPan = panMode || spacePressed;

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      const isMiddle = e.button === 1;
      const isRight = e.button === 2;
      const isLeftPan = e.button === 0 && canPan;
      if (!isMiddle && !isRight && !isLeftPan) return;
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = { x: e.clientX, y: e.clientY, panX, panY };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [canPan, panX, panY],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isPanning) return;
      setPanX(panStartRef.current.panX + (e.clientX - panStartRef.current.x));
      setPanY(panStartRef.current.panY + (e.clientY - panStartRef.current.y));
    },
    [isPanning],
  );

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    setIsPanning(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }, []);

  return {
    containerRef,
    zoom,
    panX,
    panY,
    isPanning,
    canPan,
    zoomIn,
    zoomOut,
    resetView,
    fitToView,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
