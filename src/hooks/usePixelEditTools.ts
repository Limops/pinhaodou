import { useCallback, useRef, useState } from 'react';
import { MappedPixel } from '@core/utils/pixelation';
import { PaletteColor } from '@core/utils/pixelation';
import {
  TRANSPARENT_KEY,
  transparentColorData,
  recalculateColorStats,
} from '@core/utils/pixelEditingUtils';
import { drawSinglePixelCell } from '@core/utils/pixelCanvasDraw';
import { BeadModel } from '@core/types/workbenchTypes';
import { gridCellFromCanvasPoint } from '../tools/gridHitTest';
import { floodFillPaint } from '../tools/pixelFill';

export type EditTool = 'pan' | 'brush' | 'eraser' | 'eyedropper' | 'fill';

type Snapshot = {
  mappedPixelData: MappedPixel[][];
  colorCounts: { [key: string]: { count: number; color: string } };
  totalBeadCount: number;
};

interface UsePixelEditToolsOptions {
  mappedPixelData: MappedPixel[][] | null;
  gridDimensions: { N: number; M: number } | null;
  previewCanvasSize: { cellGap: number } | null;
  colorCounts: { [key: string]: { count: number; color: string } } | null;
  totalBeadCount: number;
  beadModel: BeadModel;
  activePalette: PaletteColor[];
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onDataChange: (
    data: MappedPixel[][],
    counts: { [key: string]: { count: number; color: string } },
    total: number,
  ) => void;
}

function cloneGrid(data: MappedPixel[][]): MappedPixel[][] {
  return data.map((row) => row.map((cell) => ({ ...cell })));
}

export function usePixelEditTools({
  mappedPixelData,
  gridDimensions,
  previewCanvasSize,
  colorCounts,
  totalBeadCount,
  beadModel,
  activePalette,
  canvasRef,
  onDataChange,
}: UsePixelEditToolsOptions) {
  const [editTool, setEditTool] = useState<EditTool>('pan');
  const [brushColor, setBrushColor] = useState<MappedPixel | null>(null);

  const dataRef = useRef(mappedPixelData);
  dataRef.current = mappedPixelData;

  const undoStack = useRef<Snapshot[]>([]);
  const redoStack = useRef<Snapshot[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncHistory = useCallback(() => {
    setCanUndo(undoStack.current.length > 0);
    setCanRedo(redoStack.current.length > 0);
  }, []);

  const strokeActive = useRef(false);
  const strokeChanged = useRef(false);
  const lastCellKey = useRef<string | null>(null);

  const pushUndo = useCallback(() => {
    if (!mappedPixelData || !colorCounts) return;
    undoStack.current.push({
      mappedPixelData: cloneGrid(mappedPixelData),
      colorCounts: { ...colorCounts },
      totalBeadCount,
    });
    if (undoStack.current.length > 40) undoStack.current.shift();
    redoStack.current = [];
    syncHistory();
  }, [mappedPixelData, colorCounts, totalBeadCount, syncHistory]);

  const applyStats = useCallback(
    (data: MappedPixel[][]) => {
      const stats = recalculateColorStats(data);
      onDataChange(data, stats.colorCounts, stats.totalCount);
    },
    [onDataChange],
  );

  const paintCell = useCallback(
    (col: number, row: number, paint: MappedPixel) => {
      const data = dataRef.current;
      if (!data || !gridDimensions) return;
      const current = data[row]?.[col];
      if (!current) return;

      let newCell: MappedPixel;
      if (paint.key === TRANSPARENT_KEY) {
        newCell = { ...transparentColorData };
      } else {
        newCell = { ...paint, isExternal: false };
      }

      if (newCell.key === current.key && newCell.isExternal === current.isExternal) return;

      strokeChanged.current = true;
      const newRow = [...data[row]];
      newRow[col] = newCell;
      const newData = data.slice();
      newData[row] = newRow;
      dataRef.current = newData;

      const canvas = canvasRef.current;
      if (canvas && previewCanvasSize) {
        drawSinglePixelCell(canvas, col, row, newCell, gridDimensions, {
          beadModel,
          cellGap: previewCanvasSize.cellGap,
        });
      }
    },
    [beadModel, canvasRef, gridDimensions, previewCanvasSize],
  );

  const commitStroke = useCallback(() => {
    if (!strokeActive.current) return;
    strokeActive.current = false;
    lastCellKey.current = null;
    if (strokeChanged.current && dataRef.current) {
      applyStats(dataRef.current);
    }
    strokeChanged.current = false;
  }, [applyStats]);

  const cellAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !gridDimensions) return null;
      return gridCellFromCanvasPoint(
        clientX,
        clientY,
        canvas,
        gridDimensions,
        previewCanvasSize?.cellGap ?? 1,
      );
    },
    [canvasRef, gridDimensions, previewCanvasSize],
  );

  const resolveBrush = useCallback((): MappedPixel | null => {
    if (brushColor) return brushColor;
    const first = activePalette[0];
    if (!first) return null;
    return { key: first.key, color: first.hex };
  }, [activePalette, brushColor]);

  const actOnCell = useCallback(
    (col: number, row: number) => {
      const data = dataRef.current;
      if (!data) return;

      if (editTool === 'brush') {
        const paint = resolveBrush();
        if (paint) paintCell(col, row, paint);
        return;
      }

      if (editTool === 'eraser') {
        const cell = data[row]?.[col];
        if (!cell || cell.isExternal || cell.key === TRANSPARENT_KEY) return;
        paintCell(col, row, transparentColorData);
        return;
      }

      if (editTool === 'eyedropper') {
        const cell = data[row]?.[col];
        if (cell && !cell.isExternal && cell.key !== TRANSPARENT_KEY) {
          setBrushColor({ key: cell.key, color: cell.color });
          setEditTool('brush');
        }
        return;
      }

      if (editTool === 'fill') {
        const paint = resolveBrush();
        if (!paint || !gridDimensions) return;
        pushUndo();
        const filled = floodFillPaint(data, gridDimensions, row, col, paint);
        dataRef.current = filled;
        applyStats(filled);
      }
    },
    [applyStats, editTool, gridDimensions, paintCell, pushUndo, resolveBrush],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 || editTool === 'pan' || !mappedPixelData) return;
      e.preventDefault();
      e.stopPropagation();

      if (editTool === 'fill' || editTool === 'eyedropper') {
        const cell = cellAt(e.clientX, e.clientY);
        if (cell) actOnCell(cell.col, cell.row);
        return;
      }

      pushUndo();
      strokeActive.current = true;
      strokeChanged.current = false;
      lastCellKey.current = null;
      dataRef.current = mappedPixelData;

      const cell = cellAt(e.clientX, e.clientY);
      if (cell) {
        lastCellKey.current = `${cell.col},${cell.row}`;
        actOnCell(cell.col, cell.row);
      }
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [actOnCell, cellAt, editTool, mappedPixelData, pushUndo],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!strokeActive.current || editTool === 'pan' || editTool === 'fill') return;
      const cell = cellAt(e.clientX, e.clientY);
      if (!cell) return;
      const key = `${cell.col},${cell.row}`;
      if (key === lastCellKey.current) return;
      lastCellKey.current = key;
      actOnCell(cell.col, cell.row);
    },
    [actOnCell, cellAt, editTool],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!strokeActive.current) return;
      commitStroke();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    },
    [commitStroke],
  );

  const undo = useCallback(() => {
    const prev = undoStack.current.pop();
    if (!prev || !mappedPixelData || !colorCounts) return;
    redoStack.current.push({
      mappedPixelData: cloneGrid(mappedPixelData),
      colorCounts: { ...colorCounts },
      totalBeadCount,
    });
    onDataChange(prev.mappedPixelData, prev.colorCounts, prev.totalBeadCount);
    syncHistory();
  }, [colorCounts, mappedPixelData, onDataChange, syncHistory, totalBeadCount]);

  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next || !mappedPixelData || !colorCounts) return;
    undoStack.current.push({
      mappedPixelData: cloneGrid(mappedPixelData),
      colorCounts: { ...colorCounts },
      totalBeadCount,
    });
    onDataChange(next.mappedPixelData, next.colorCounts, next.totalBeadCount);
    syncHistory();
  }, [colorCounts, mappedPixelData, onDataChange, syncHistory, totalBeadCount]);

  const editCursor =
    editTool === 'brush'
      ? 'crosshair'
      : editTool === 'eraser'
        ? 'cell'
        : editTool === 'eyedropper'
          ? 'copy'
          : editTool === 'fill'
            ? 'pointer'
            : 'default';

  return {
    editTool,
    setEditTool,
    brushColor: brushColor ?? (activePalette[0] ? { key: activePalette[0].key, color: activePalette[0].hex } : null),
    setBrushColor,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    undo,
    redo,
    canUndo,
    canRedo,
    editCursor,
    isEditActive: editTool !== 'pan',
  };
}
