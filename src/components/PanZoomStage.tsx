import { ReactNode, useEffect } from 'react';
import { useCanvasPanZoom } from '../hooks/useCanvasPanZoom';

interface PanZoomStageProps {
  children: ReactNode;
  contentWidth: number;
  contentHeight: number;
  gridPitch?: number;
  className?: string;
  panMode?: boolean;
}

export default function PanZoomStage({
  children,
  contentWidth,
  contentHeight,
  gridPitch,
  className = '',
  panMode = false,
}: PanZoomStageProps) {
  const {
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
  } = useCanvasPanZoom({ panMode });

  useEffect(() => {
    if (contentWidth > 0 && contentHeight > 0) fitToView(contentWidth, contentHeight);
  }, [contentWidth, contentHeight, fitToView]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (contentWidth > 0 && contentHeight > 0) fitToView(contentWidth, contentHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef, contentWidth, contentHeight, fitToView]);

  const cursor = isPanning ? 'grabbing' : canPan ? 'grab' : 'default';

  return (
    <div className={`pan-zoom-root ${className}`}>
      <div
        ref={containerRef}
        className="pan-zoom-viewport workbench-canvas-bg"
        style={{ cursor }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onContextMenu={(e) => canPan && e.preventDefault()}
      >
        <div
          className="pan-zoom-layer"
          style={{
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            transformOrigin: '0 0',
            width: contentWidth,
            height: contentHeight,
          }}
        >
          {gridPitch && gridPitch > 0 && (
            <div
              className="pan-zoom-grid"
              style={{
                width: contentWidth,
                height: contentHeight,
                backgroundSize: `${gridPitch}px ${gridPitch}px`,
              }}
              aria-hidden
            />
          )}
          {children}
        </div>
      </div>
      <div className="pan-zoom-controls">
        <button type="button" onClick={zoomOut} title="缩小" aria-label="缩小">
          −
        </button>
        <span className="pan-zoom-label">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={zoomIn} title="放大" aria-label="放大">
          +
        </button>
        <button type="button" onClick={() => fitToView(contentWidth, contentHeight)} title="适应窗口">
          适应
        </button>
        <button type="button" onClick={resetView} title="重置视图">
          1:1
        </button>
      </div>
      <p className="pan-zoom-hint">滚轮缩放 · 按住空格或中键拖拽平移</p>
    </div>
  );
}
