import { MappedPixel } from '@core/utils/pixelation';
import { TRANSPARENT_KEY } from '@core/utils/pixelEditingUtils';

/** 同色连通区域填充为指定颜色 */
export function floodFillPaint(
  pixelData: MappedPixel[][],
  gridDimensions: { N: number; M: number },
  startRow: number,
  startCol: number,
  fillColor: MappedPixel,
): MappedPixel[][] {
  const { N, M } = gridDimensions;
  const start = pixelData[startRow]?.[startCol];
  if (!start || start.isExternal) return pixelData;

  const targetHex = start.color.toUpperCase();
  const fillHex = fillColor.color.toUpperCase();
  if (targetHex === fillHex && start.isExternal === !!fillColor.isExternal) return pixelData;

  const next = pixelData.map((row) => row.map((cell) => ({ ...cell })));
  const visited = Array.from({ length: M }, () => Array(N).fill(false));
  const stack = [{ row: startRow, col: startCol }];

  while (stack.length > 0) {
    const { row, col } = stack.pop()!;
    if (row < 0 || row >= M || col < 0 || col >= N || visited[row][col]) continue;

    const cell = next[row][col];
    if (!cell || cell.isExternal || cell.color.toUpperCase() !== targetHex) continue;

    visited[row][col] = true;
    next[row][col] =
      fillColor.key === TRANSPARENT_KEY
        ? { key: TRANSPARENT_KEY, color: '#FFFFFF', isExternal: true }
        : { ...fillColor, isExternal: false };

    stack.push(
      { row: row - 1, col },
      { row: row + 1, col },
      { row, col: col - 1 },
      { row, col: col + 1 },
    );
  }

  return next;
}
