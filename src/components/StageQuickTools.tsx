import { ImageAdjustParams } from '@core/utils/imageAdjustUtils';
import { ImageToolTransform } from '../tools/imagePrepare';

interface StageQuickToolsProps {
  busy: boolean;
  hasImage: boolean;
  excludedCount: number;
  transform: ImageToolTransform;
  onChangeImage: () => void;
  onTransformChange: (next: ImageToolTransform) => void;
  onAutoEnhance: () => void;
  onRestoreColors: () => void;
  onResetImageTools: () => void;
  imageAdjust: ImageAdjustParams;
}

export default function StageQuickTools({
  busy,
  hasImage,
  excludedCount,
  transform,
  onChangeImage,
  onTransformChange,
  onAutoEnhance,
  onRestoreColors,
  onResetImageTools,
  imageAdjust,
}: StageQuickToolsProps) {
  if (!hasImage) return null;

  const adjustDirty =
    transform.flipH ||
    transform.flipV ||
    transform.rotation !== 0 ||
    imageAdjust.brightness !== 0 ||
    imageAdjust.contrast !== 0 ||
    imageAdjust.saturation !== 0 ||
    imageAdjust.temperature !== 0;

  return (
    <div className="stage-quick-tools" role="toolbar" aria-label="快捷工具">
      <button type="button" className="quick-tool" disabled={busy} onClick={onChangeImage}>
        换图
      </button>
      <button
        type="button"
        className={`quick-tool${transform.flipH ? ' is-active' : ''}`}
        disabled={busy}
        title="水平翻转"
        onClick={() => onTransformChange({ ...transform, flipH: !transform.flipH })}
      >
        ↔
      </button>
      <button
        type="button"
        className={`quick-tool${transform.flipV ? ' is-active' : ''}`}
        disabled={busy}
        title="垂直翻转"
        onClick={() => onTransformChange({ ...transform, flipV: !transform.flipV })}
      >
        ↕
      </button>
      <button
        type="button"
        className="quick-tool"
        disabled={busy}
        title="顺时针旋转 90°"
        onClick={() =>
          onTransformChange({
            ...transform,
            rotation: ((transform.rotation + 90) % 360) as ImageToolTransform['rotation'],
          })
        }
      >
        ↻
      </button>
      <span className="stage-quick-tools__sep" aria-hidden="true" />
      <button type="button" className="quick-tool" disabled={busy} onClick={onAutoEnhance}>
        自动增强
      </button>
      {adjustDirty && (
        <button type="button" className="quick-tool" disabled={busy} onClick={onResetImageTools}>
          重置调整
        </button>
      )}
      {excludedCount > 0 && (
        <button type="button" className="quick-tool" disabled={busy} onClick={onRestoreColors}>
          恢复颜色({excludedCount})
        </button>
      )}
    </div>
  );
}
