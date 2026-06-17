import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculatePixelGrid,
  mergeSimilarConnectedRegions,
  removeIsolatedSpeckles,
  MappedPixel,
  PixelationMode,
} from '@core/utils/pixelation';
import { ColorSystem } from '@core/utils/colorSystemUtils';
import { PaletteKitId } from '@core/utils/palettePresets';
import { recalculateColorCounts } from '@core/utils/pixelReprocess';
import { drawPixelatedGrid } from '@core/utils/pixelCanvasDraw';
import {
  computeSquarePreviewCanvasSize,
  ORIGINAL_MODE_MAX_GRID,
  ORIGINAL_MODE_MIN_GRID,
} from '@core/utils/printPreviewUtils';
import { downloadImage, exportCsvData } from '@core/utils/imageDownloader';
import { downloadGridMoldStl } from '@core/utils/gridMoldGeometry';
import { defaultGridMoldSettings } from '@core/types/gridMoldTypes';
import { BeadModel } from '@core/types/workbenchTypes';
import { GridDownloadOptions } from '@core/types/downloadTypes';
import { buildActivePalette } from '../perler/buildPalette';
import {
  DEFAULT_IMAGE_ADJUST,
  ImageAdjustParams,
} from '@core/utils/imageAdjustUtils';
import {
  DEFAULT_IMAGE_TOOL_TRANSFORM,
  ImageToolTransform,
  prepareSourceImage,
} from '../tools/imagePrepare';
import { AUTO_ENHANCE_ADJUST } from '../tools/quickPresets';

export type StageTab = 'pattern' | 'original' | 'colors';

export function usePerlerPipeline(options?: { onAfterExport?: () => void }) {
  const onAfterExport = options?.onAfterExport;
  const [sourceImageSrc, setSourceImageSrc] = useState<string | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [imageTransform, setImageTransform] = useState<ImageToolTransform>(DEFAULT_IMAGE_TOOL_TRANSFORM);
  const [imageAdjust, setImageAdjust] = useState<ImageAdjustParams>(DEFAULT_IMAGE_ADJUST);
  const [fileName, setFileName] = useState('未选择图片');
  const [granularity, setGranularity] = useState(50);
  const [similarityThreshold, setSimilarityThreshold] = useState(8);
  const [pixelationMode, setPixelationMode] = useState<PixelationMode>(PixelationMode.Faithful);
  const [paletteKit, setPaletteKit] = useState<PaletteKitId>('mard_221');
  const [colorSystem, setColorSystem] = useState<ColorSystem>('MARD');
  const [beadModel, setBeadModel] = useState<BeadModel>('grid-hollow-round');
  const [stageTab, setStageTab] = useState<StageTab>('pattern');
  const [excludedHexKeys, setExcludedHexKeys] = useState<Set<string>>(() => new Set());
  const [mappedPixelData, setMappedPixelData] = useState<MappedPixel[][] | null>(null);
  const [gridDimensions, setGridDimensions] = useState<{ N: number; M: number } | null>(null);
  const [colorCounts, setColorCounts] = useState<{ [key: string]: { count: number; color: string } } | null>(null);
  const [totalBeadCount, setTotalBeadCount] = useState(0);
  const [status, setStatus] = useState('上传图片开始生成拼豆图纸');
  const [busy, setBusy] = useState(false);
  const [hoverCell, setHoverCell] = useState<{ key: string; color: string; col: number; row: number } | null>(
    null,
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const changeImageInputRef = useRef<HTMLInputElement>(null);

  const activePalette = useMemo(
    () => buildActivePalette(paletteKit, {}, excludedHexKeys, colorSystem),
    [paletteKit, excludedHexKeys, colorSystem],
  );

  const previewCanvasSize = useMemo(() => {
    if (!gridDimensions) return null;
    const { width, height, cellSize } = computeSquarePreviewCanvasSize(
      gridDimensions.N,
      gridDimensions.M,
    );
    const cellGap = 1;
    return { width, height, cellSize, pitch: cellSize + cellGap, cellGap };
  }, [gridDimensions]);

  const redraw = useCallback(
    (data: MappedPixel[][], dims: { N: number; M: number }) => {
      drawPixelatedGrid(data, canvasRef.current, dims, { beadModel });
    },
    [beadModel],
  );

  useEffect(() => {
    if (mappedPixelData && gridDimensions) redraw(mappedPixelData, gridDimensions);
  }, [beadModel, gridDimensions, mappedPixelData, redraw]);

  const processImage = useCallback(
    async (src: string, name: string, palette = activePalette) => {
      if (palette.length === 0) {
        setStatus('当前色板为空，请恢复部分颜色');
        return;
      }

      setBusy(true);
      setStatus('正在像素化…');

      try {
        const { dataUrl, width, height } = await prepareSourceImage(src, imageTransform, imageAdjust);
        setImageSrc(dataUrl);

        const aspect = height / width;
        const N = Math.max(ORIGINAL_MODE_MIN_GRID, Math.min(ORIGINAL_MODE_MAX_GRID, granularity));
        const M = Math.max(ORIGINAL_MODE_MIN_GRID, Math.min(ORIGINAL_MODE_MAX_GRID, Math.round(N * aspect)));

        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onerror = () => reject(new Error('image'));
          el.onload = () => resolve(el);
          el.src = dataUrl;
        });

        if (!offscreenRef.current) offscreenRef.current = document.createElement('canvas');
        const oc = offscreenRef.current;
        oc.width = img.width;
        oc.height = img.height;
        const octx = oc.getContext('2d', { willReadFrequently: true });
        if (!octx) throw new Error('canvas');

        octx.drawImage(img, 0, 0);
        const fallback = palette.find((p) => p.hex.toUpperCase() === '#FFFFFF') ?? palette[0];

        const initial = calculatePixelGrid(
          octx,
          img.width,
          img.height,
          N,
          M,
          palette,
          pixelationMode,
          fallback,
          { useEnhancedPipeline: true },
        );
        const merged = mergeSimilarConnectedRegions(initial, palette, similarityThreshold);
        const finalData =
          pixelationMode === PixelationMode.Faithful
            ? removeIsolatedSpeckles(merged, 3)
            : merged;

        const { counts, total } = recalculateColorCounts(finalData);
        setMappedPixelData(finalData);
        setGridDimensions({ N, M });
        setColorCounts(counts);
        setTotalBeadCount(total);
        redraw(finalData, { N, M });
        setStageTab('pattern');
        setStatus(`已生成 ${N}×${M} 网格，共 ${total} 粒`);
        setFileName(name);
      } catch {
        setStatus('处理失败，请换一张图重试');
      } finally {
        setBusy(false);
      }
    },
    [
      activePalette,
      granularity,
      imageAdjust,
      imageTransform,
      pixelationMode,
      redraw,
      similarityThreshold,
    ],
  );

  const skipParamsReprocess = useRef(true);
  useEffect(() => {
    if (skipParamsReprocess.current) {
      skipParamsReprocess.current = false;
      return;
    }
    if (sourceImageSrc) void processImage(sourceImageSrc, fileName);
  }, [granularity, similarityThreshold, pixelationMode, paletteKit, fileName, sourceImageSrc, processImage]);

  const skipImageToolsReprocess = useRef(true);

  const onFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      skipImageToolsReprocess.current = true;
      setImageTransform(DEFAULT_IMAGE_TOOL_TRANSFORM);
      setImageAdjust(DEFAULT_IMAGE_ADJUST);
      setSourceImageSrc(reader.result);
      setFileName(file.name);
      void processImage(reader.result, file.name);
    };
    reader.readAsDataURL(file);
  }, [processImage]);

  const triggerChangeImage = useCallback(() => {
    changeImageInputRef.current?.click();
  }, []);

  const resetImageTools = useCallback(() => {
    setImageTransform(DEFAULT_IMAGE_TOOL_TRANSFORM);
    setImageAdjust(DEFAULT_IMAGE_ADJUST);
  }, []);

  const applyAutoEnhance = useCallback(() => {
    setImageAdjust(AUTO_ENHANCE_ADJUST);
  }, []);

  const restoreAllColors = useCallback(() => {
    setExcludedHexKeys(new Set());
  }, []);

  useEffect(() => {
    if (skipImageToolsReprocess.current) {
      skipImageToolsReprocess.current = false;
      return;
    }
    if (!sourceImageSrc) return;
    const timer = window.setTimeout(() => {
      void processImage(sourceImageSrc, fileName);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [imageTransform, imageAdjust, sourceImageSrc, fileName, processImage]);

  const skipExcludeReprocess = useRef(true);
  useEffect(() => {
    if (skipExcludeReprocess.current) {
      skipExcludeReprocess.current = false;
      return;
    }
    if (sourceImageSrc) void processImage(sourceImageSrc, fileName);
  }, [excludedHexKeys, fileName, sourceImageSrc, processImage]);

  const applyManualEdit = useCallback(
    (
      data: MappedPixel[][],
      counts: { [key: string]: { count: number; color: string } },
      total: number,
    ) => {
      setMappedPixelData(data);
      setColorCounts(counts);
      setTotalBeadCount(total);
      if (gridDimensions) redraw(data, gridDimensions);
    },
    [gridDimensions, redraw],
  );

  const toggleExclude = useCallback((hexKey: string) => {
    const normalized = hexKey.toUpperCase();
    setExcludedHexKeys((prev) => {
      const next = new Set(prev);
      if (next.has(normalized)) next.delete(normalized);
      else next.add(normalized);
      return next;
    });
  }, []);

  const downloadPattern = useCallback(
    async (includeStats: boolean) => {
      if (!mappedPixelData || !gridDimensions) {
        setStatus('请先生成图纸再导出');
        return;
      }
      setBusy(true);
      setStatus('正在生成图纸…');
      try {
        const options: GridDownloadOptions = {
          showGrid: true,
          gridInterval: 5,
          showCoordinates: false,
          showCellNumbers: true,
          gridLineColor: '#cccccc',
          includeStats,
          exportCsv: false,
          exportFormat: 'png',
        };
        await downloadImage({
          mappedPixelData,
          gridDimensions,
          colorCounts,
          totalBeadCount,
          options,
          activeBeadPalette: activePalette,
          selectedColorSystem: colorSystem,
          beadModel,
        });
        setStatus(includeStats ? '已下载图纸 + 采购清单' : '已下载图纸');
        onAfterExport?.();
      } catch {
        setStatus('图纸导出失败，请重试');
      } finally {
        setBusy(false);
      }
    },
    [activePalette, beadModel, colorCounts, colorSystem, gridDimensions, mappedPixelData, onAfterExport, totalBeadCount],
  );

  const exportCsv = useCallback(() => {
    if (!mappedPixelData || !gridDimensions) {
      setStatus('请先生成图纸再导出');
      return;
    }
    exportCsvData({ mappedPixelData, gridDimensions, selectedColorSystem: colorSystem });
    setStatus('已导出 CSV 像素数据');
    onAfterExport?.();
  }, [colorSystem, gridDimensions, mappedPixelData, onAfterExport]);

  const downloadMold = useCallback(async () => {
    if (!mappedPixelData || !gridDimensions) {
      setStatus('请先生成图纸再导出模具');
      return;
    }
    setBusy(true);
    setStatus('正在生成敲豆模具…');
    try {
      const settings = {
        ...defaultGridMoldSettings(),
        gridColumns: gridDimensions.N,
      };
      const ok = await downloadGridMoldStl(mappedPixelData, gridDimensions, settings, beadModel);
      setStatus(ok ? '已下载敲豆模具 ZIP（STL）' : '模具生成失败：无有效颗粒');
      if (ok) onAfterExport?.();
    } catch {
      setStatus('模具导出失败，请重试');
    } finally {
      setBusy(false);
    }
  }, [beadModel, gridDimensions, mappedPixelData, onAfterExport]);

  const onCanvasHover = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!mappedPixelData || !gridDimensions || !previewCanvasSize) {
        setHoverCell(null);
        return;
      }
      const canvas = e.currentTarget;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      const { pitch, cellGap } = previewCanvasSize;
      const col = Math.floor((x - cellGap) / pitch);
      const row = Math.floor((y - cellGap) / pitch);
      const { N, M } = gridDimensions;
      if (col < 0 || row < 0 || col >= N || row >= M) {
        setHoverCell(null);
        return;
      }
      const cell = mappedPixelData[row][col];
      if (!cell || cell.isExternal) {
        setHoverCell(null);
        return;
      }
      const displayKey =
        activePalette.find((p) => p.hex.toUpperCase() === cell.color.toUpperCase())?.key ?? cell.key;
      setHoverCell({ key: displayKey, color: cell.color, col: col + 1, row: row + 1 });
    },
    [activePalette, gridDimensions, mappedPixelData, previewCanvasSize],
  );

  const clearHoverCell = useCallback(() => setHoverCell(null), []);

  const colorList = useMemo(() => {
    if (!colorCounts) return [];
    return Object.entries(colorCounts)
      .map(([hex, info]) => ({
        hex,
        count: info.count,
        displayKey:
          activePalette.find((p) => p.hex.toUpperCase() === hex.toUpperCase())?.key ?? hex,
        excluded: excludedHexKeys.has(hex.toUpperCase()),
      }))
      .sort((a, b) => b.count - a.count);
  }, [activePalette, colorCounts, excludedHexKeys]);

  return {
    canvasRef,
    changeImageInputRef,
    imageSrc,
    sourceImageSrc,
    fileName,
    imageTransform,
    setImageTransform,
    imageAdjust,
    setImageAdjust,
    resetImageTools,
    applyAutoEnhance,
    restoreAllColors,
    excludedCount: excludedHexKeys.size,
    triggerChangeImage,
    granularity,
    setGranularity,
    similarityThreshold,
    setSimilarityThreshold,
    pixelationMode,
    setPixelationMode,
    paletteKit,
    setPaletteKit,
    colorSystem,
    setColorSystem,
    beadModel,
    setBeadModel,
    stageTab,
    setStageTab,
    mappedPixelData,
    gridDimensions,
    colorCounts,
    previewCanvasSize,
    totalBeadCount,
    colorList,
    hoverCell,
    onCanvasHover,
    clearHoverCell,
    status,
    busy,
    onFile,
    applyManualEdit,
    activePalette,
    toggleExclude,
    downloadPattern,
    exportCsv,
    downloadMold,
    canExport: !!mappedPixelData && !!gridDimensions && activePalette.length > 0,
  };
}
