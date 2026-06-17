import { computeSquarePreviewCanvasSize } from '@core/utils/printPreviewUtils';

export function gridCellFromCanvasPoint(
  clientX: number,
  clientY: number,
  canvas: HTMLCanvasElement,
  gridDimensions: { N: number; M: number },
  cellGap = 1,
): { col: number; row: number } | null {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (clientX - rect.left) * scaleX;
  const y = (clientY - rect.top) * scaleY;
  const { cellSize } = computeSquarePreviewCanvasSize(
    gridDimensions.N,
    gridDimensions.M,
    undefined,
    cellGap,
  );
  const pitch = cellSize + cellGap;
  const col = Math.floor((x - cellGap) / pitch);
  const row = Math.floor((y - cellGap) / pitch);
  const { N, M } = gridDimensions;
  if (col < 0 || row < 0 || col >= N || row >= M) return null;
  return { col, row };
}
