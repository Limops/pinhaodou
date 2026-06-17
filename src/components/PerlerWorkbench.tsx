import { useMemo, useState } from 'react';
import { PixelationMode } from '@core/utils/pixelation';
import { colorSystemOptions } from '@core/utils/colorSystemUtils';
import { PALETTE_KIT_OPTIONS } from '@core/utils/palettePresets';
import { BeadModel } from '@core/types/workbenchTypes';
import { buildCssFilterForAdjust } from '@core/utils/imageAdjustUtils';
import { usePerlerPipeline, type StageTab } from '../hooks/usePerlerPipeline';
import PanZoomStage from './PanZoomStage';
import ImageToolsPanel from './ImageToolsPanel';
import StageQuickTools from './StageQuickTools';
import RailTabs, { type RailTab } from './RailTabs';
import EditToolsBar from './EditToolsBar';
import { usePixelEditTools } from '../hooks/usePixelEditTools';

const BEAD_MODEL_OPTIONS: { key: BeadModel; label: string }[] = [
  { key: 'grid-square', label: '方格' },
  { key: 'grid-round', label: '圆珠' },
  { key: 'grid-hollow-round', label: '中空圆珠' },
  { key: 'bead-solid', label: '实心珠' },
];

const STAGE_TABS: { key: StageTab; label: string }[] = [
  { key: 'pattern', label: '像素预览' },
  { key: 'original', label: '原图' },
  { key: 'colors', label: '色号分布' },
];

export default function PerlerWorkbench({ onAfterExport }: { onAfterExport?: () => void }) {
  const p = usePerlerPipeline({ onAfterExport });
  const [originalSize, setOriginalSize] = useState({ w: 400, h: 300 });
  const [railTab, setRailTab] = useState<RailTab>('tools');

  const viewportW = p.previewCanvasSize?.width ?? originalSize.w;
  const viewportH = p.previewCanvasSize?.height ?? originalSize.h;
  const gridPitch = p.previewCanvasSize?.pitch;

  const brushColorOptions = useMemo(
    () => p.activePalette.map((item) => ({ hex: item.hex, displayKey: item.key })),
    [p.activePalette],
  );

  const edit = usePixelEditTools({
    mappedPixelData: p.mappedPixelData,
    gridDimensions: p.gridDimensions,
    previewCanvasSize: p.previewCanvasSize,
    colorCounts: p.colorCounts,
    totalBeadCount: p.totalBeadCount,
    beadModel: p.beadModel,
    activePalette: p.activePalette,
    canvasRef: p.canvasRef,
    onDataChange: p.applyManualEdit,
  });

  const bumpGranularity = (delta: number) => {
    p.setGranularity((prev) => Math.max(5, Math.min(120, prev + delta)));
  };

  return (
    <div className="pinhd-workbench">
      <section className="pinhd-stage" aria-label="拼豆预览">
        <div className="pinhd-stage-toolbar">
          <div className="pinhd-tabs" role="tablist" aria-label="预览模式">
            {STAGE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={p.stageTab === tab.key}
                className={`pinhd-tab${p.stageTab === tab.key ? ' is-active' : ''}`}
                onClick={() => p.setStageTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {p.stageTab === 'pattern' && (
            <EditToolsBar
              disabled={!p.mappedPixelData}
              editTool={edit.editTool}
              brushColor={edit.brushColor}
              colorOptions={brushColorOptions}
              canUndo={edit.canUndo}
              canRedo={edit.canRedo}
              onToolChange={edit.setEditTool}
              onBrushColorChange={(hex, key) => edit.setBrushColor({ color: hex, key })}
              onUndo={edit.undo}
              onRedo={edit.redo}
            />
          )}

          <StageQuickTools
            busy={p.busy}
            hasImage={!!p.sourceImageSrc}
            excludedCount={p.excludedCount}
            transform={p.imageTransform}
            imageAdjust={p.imageAdjust}
            onChangeImage={p.triggerChangeImage}
            onTransformChange={p.setImageTransform}
            onAutoEnhance={p.applyAutoEnhance}
            onRestoreColors={p.restoreAllColors}
            onResetImageTools={p.resetImageTools}
          />

          {p.hoverCell && p.stageTab === 'pattern' && (
            <span className="cell-tooltip">
              <i style={{ background: p.hoverCell.color }} />
              {p.hoverCell.key} · ({p.hoverCell.col}, {p.hoverCell.row})
            </span>
          )}

          <div className="pinhd-live-status">{p.status}</div>
        </div>

        <input
          ref={p.changeImageInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) p.onFile(file);
            e.target.value = '';
          }}
        />

        {p.gridDimensions && (
          <div className="pinhd-stats-bar">
            <div className="pinhd-stat">
              <span>网格</span>
              <strong>
                {p.gridDimensions.N}×{p.gridDimensions.M}
              </strong>
            </div>
            <div className="pinhd-stat">
              <span>总粒数</span>
              <strong>{p.totalBeadCount}</strong>
            </div>
            <div className="pinhd-stat">
              <span>颜色</span>
              <strong>{p.colorList.length}</strong>
            </div>
          </div>
        )}

        <div className="pinhd-stage-body">
          {!p.imageSrc ? (
            <label
              className="stage-empty-drop"
              htmlFor="perlerImageInputStage"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file?.type.startsWith('image/')) p.onFile(file);
              }}
            >
              <strong>拖入图片或点击上传</strong>
              <span>JPG / PNG · 全部在浏览器本地处理</span>
              <input
                id="perlerImageInputStage"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) p.onFile(file);
                }}
              />
            </label>
          ) : (
            <>
              <div className={`preview-pane${p.stageTab === 'pattern' ? ' is-active' : ''}`}>
                {p.previewCanvasSize ? (
                  <PanZoomStage
                    contentWidth={viewportW}
                    contentHeight={viewportH}
                    gridPitch={gridPitch}
                    className="preview-pan-zoom"
                    panMode={edit.editTool === 'pan'}
                  >
                    <canvas
                      ref={p.canvasRef}
                      className="pixel-canvas"
                      width={viewportW}
                      height={viewportH}
                      style={{
                        cursor: edit.editCursor,
                        touchAction: edit.isEditActive ? 'none' : undefined,
                      }}
                      onPointerDown={edit.handlePointerDown}
                      onPointerMove={edit.handlePointerMove}
                      onPointerUp={edit.handlePointerUp}
                      onPointerLeave={edit.handlePointerUp}
                      onMouseMove={edit.isEditActive ? undefined : p.onCanvasHover}
                      onMouseLeave={edit.isEditActive ? undefined : p.clearHoverCell}
                    />
                  </PanZoomStage>
                ) : (
                  <p className="status status--center">处理中…</p>
                )}
              </div>

              <div className={`preview-pane${p.stageTab === 'original' ? ' is-active' : ''}`}>
                <PanZoomStage
                  contentWidth={originalSize.w}
                  contentHeight={originalSize.h}
                  className="preview-pan-zoom"
                >
                  <img
                    className="original-preview-img"
                    src={p.imageSrc}
                    alt="原图"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      const max = 800;
                      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
                      setOriginalSize({
                        w: Math.round(img.naturalWidth * scale),
                        h: Math.round(img.naturalHeight * scale),
                      });
                    }}
                    style={{
                      width: originalSize.w,
                      height: originalSize.h,
                      filter: buildCssFilterForAdjust(p.imageAdjust),
                    }}
                  />
                </PanZoomStage>
              </div>

              <div className={`preview-pane preview-pane--colors${p.stageTab === 'colors' ? ' is-active' : ''}`}>
                <div className="palette--stage">
                  {p.colorList.map((item) => (
                    <button
                      key={item.hex}
                      type="button"
                      className={`color-card${item.excluded ? ' is-excluded' : ''}`}
                      onClick={() => p.toggleExclude(item.hex)}
                      title={item.excluded ? '点击恢复' : '点击排除'}
                    >
                      <i style={{ background: item.hex }} />
                      <span className="color-card-key">{item.displayKey}</span>
                      <span className="color-card-count">{item.count} 粒</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <RailTabs active={railTab} onChange={setRailTab}>
        {railTab === 'tools' && (
          <>
            <section className="rail-block rail-block--compact">
              <p className="rail-eyebrow">导入</p>
              <label
                className="drop-zone drop-zone--compact"
                htmlFor="perlerImageInput"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file?.type.startsWith('image/')) p.onFile(file);
                }}
              >
                <strong>{p.imageSrc ? '换图' : '上传图片'}</strong>
                <span>{p.fileName}</span>
              </label>
              <input
                id="perlerImageInput"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) p.onFile(file);
                  e.target.value = '';
                }}
              />
            </section>
            {p.sourceImageSrc && (
              <ImageToolsPanel
                busy={p.busy}
                adjust={p.imageAdjust}
                onAdjustChange={p.setImageAdjust}
              />
            )}
          </>
        )}

        {railTab === 'params' && (
          <section className="rail-block rail-block--compact">
            <p className="rail-eyebrow">像素化</p>
            <div className="field field--compact">
              <label htmlFor="granularity">
                横向格数
                <span className="value">{p.granularity}</span>
              </label>
              <div className="field-stepper">
                <button type="button" disabled={p.busy} onClick={() => bumpGranularity(-5)}>
                  −5
                </button>
                <input
                  id="granularity"
                  type="range"
                  min={5}
                  max={120}
                  step={1}
                  value={p.granularity}
                  onChange={(e) => p.setGranularity(Number(e.target.value))}
                  disabled={p.busy}
                />
                <button type="button" disabled={p.busy} onClick={() => bumpGranularity(5)}>
                  +5
                </button>
              </div>
            </div>
            <div className="field field--compact">
              <label htmlFor="threshold">
                颜色合并
                <span className="value">{p.similarityThreshold}</span>
              </label>
              <input
                id="threshold"
                type="range"
                min={0}
                max={30}
                step={1}
                value={p.similarityThreshold}
                onChange={(e) => p.setSimilarityThreshold(Number(e.target.value))}
                disabled={p.busy}
              />
            </div>
            <div className="rail-select-grid">
              <div className="field field--compact">
                <label htmlFor="pixelMode">解析风格</label>
                <select
                  id="pixelMode"
                  value={p.pixelationMode}
                  onChange={(e) => p.setPixelationMode(e.target.value as PixelationMode)}
                  disabled={p.busy}
                >
                  <option value={PixelationMode.Faithful}>高保真</option>
                  <option value={PixelationMode.Dominant}>卡通</option>
                  <option value={PixelationMode.Average}>真实</option>
                </select>
              </div>
              <div className="field field--compact">
                <label htmlFor="beadModel">豆模型</label>
                <select
                  id="beadModel"
                  value={p.beadModel}
                  onChange={(e) => p.setBeadModel(e.target.value as BeadModel)}
                  disabled={p.busy}
                >
                  {BEAD_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field field--compact">
                <label htmlFor="paletteKit">色板</label>
                <select
                  id="paletteKit"
                  value={p.paletteKit}
                  onChange={(e) => p.setPaletteKit(e.target.value as typeof p.paletteKit)}
                  disabled={p.busy}
                >
                  {PALETTE_KIT_OPTIONS.filter((k) => k.id !== 'custom').map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field field--compact">
                <label htmlFor="colorSystem">店家色号</label>
                <select
                  id="colorSystem"
                  value={p.colorSystem}
                  onChange={(e) => p.setColorSystem(e.target.value as typeof p.colorSystem)}
                  disabled={p.busy}
                >
                  {colorSystemOptions.map((o) => (
                    <option key={o.key} value={o.key}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>
        )}

        {railTab === 'colors' && (
          <section className="rail-block rail-block--compact rail-block--fill">
            <p className="rail-eyebrow">色号 · 点击排除杂色</p>
            <div className="segment-list segment-list--scroll">
              {p.colorList.length === 0 ? (
                <p className="status status--compact">上传图片后显示</p>
              ) : (
                p.colorList.map((item) => (
                  <button
                    key={item.hex}
                    type="button"
                    className={`segment-chip${item.excluded ? '' : ' active'}`}
                    onClick={() => p.toggleExclude(item.hex)}
                    title={item.excluded ? '点击恢复' : '点击排除'}
                  >
                    <i style={{ background: item.hex }} />
                    {item.displayKey} · {item.count}
                  </button>
                ))
              )}
            </div>
            {p.excludedCount > 0 && (
              <button
                type="button"
                className="tool-btn tool-btn--ghost"
                disabled={p.busy}
                onClick={p.restoreAllColors}
              >
                恢复全部颜色
              </button>
            )}
          </section>
        )}

        {railTab === 'export' && (
          <section className="rail-block rail-block--compact">
            <p className="rail-eyebrow">导出</p>
            <div className="buttons buttons--stack">
              <button
                type="button"
                className="primary"
                disabled={!p.canExport || p.busy}
                onClick={() => p.downloadPattern(false)}
              >
                下载带色号图纸
              </button>
              <button
                type="button"
                disabled={!p.canExport || p.busy}
                onClick={() => p.downloadPattern(true)}
              >
                图纸 + 采购清单
              </button>
              <button type="button" disabled={!p.canExport || p.busy} onClick={p.exportCsv}>
                导出 CSV
              </button>
              <button type="button" disabled={!p.canExport || p.busy} onClick={p.downloadMold}>
                导出 STL 模具
              </button>
            </div>
            <p className="export-warning">本地运算，不上传服务器</p>
          </section>
        )}
      </RailTabs>
    </div>
  );
}
