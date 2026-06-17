import { EditTool } from '../hooks/usePixelEditTools';

const TOOLS: { key: EditTool; label: string; title: string }[] = [
  { key: 'pan', label: '移动', title: '拖动画布（或按住空格）' },
  { key: 'brush', label: '画笔', title: '单击/拖拽绘制' },
  { key: 'eraser', label: '橡皮', title: '擦除像素' },
  { key: 'eyedropper', label: '吸管', title: '吸取颜色' },
  { key: 'fill', label: '填充', title: '填充同色连通区域' },
];

interface EditToolsBarProps {
  disabled: boolean;
  editTool: EditTool;
  brushColor: { color: string; key: string } | null;
  colorOptions: { hex: string; displayKey: string }[];
  canUndo: boolean;
  canRedo: boolean;
  onToolChange: (tool: EditTool) => void;
  onBrushColorChange: (hex: string, key: string) => void;
  onUndo: () => void;
  onRedo: () => void;
}

export default function EditToolsBar({
  disabled,
  editTool,
  brushColor,
  colorOptions,
  canUndo,
  canRedo,
  onToolChange,
  onBrushColorChange,
  onUndo,
  onRedo,
}: EditToolsBarProps) {
  if (disabled) return null;

  return (
    <div className="edit-tools-bar" role="toolbar" aria-label="像素编辑工具">
      {TOOLS.map((tool) => (
        <button
          key={tool.key}
          type="button"
          className={`edit-tool-btn${editTool === tool.key ? ' is-active' : ''}`}
          title={tool.title}
          onClick={() => onToolChange(tool.key)}
        >
          {tool.label}
        </button>
      ))}
      <span className="edit-tools-bar__sep" aria-hidden="true" />
      <button type="button" className="edit-tool-btn" disabled={!canUndo} onClick={onUndo} title="撤销">
        撤销
      </button>
      <button type="button" className="edit-tool-btn" disabled={!canRedo} onClick={onRedo} title="重做">
        重做
      </button>
      {brushColor && (
        <label className="edit-brush-swatch" title="当前画笔颜色">
          <i style={{ background: brushColor.color }} />
          <select
            value={brushColor.color.toUpperCase()}
            onChange={(e) => {
              const hex = e.target.value.toUpperCase();
              const opt = colorOptions.find((c) => c.hex.toUpperCase() === hex);
              onBrushColorChange(hex, opt?.displayKey ?? hex);
            }}
          >
            {colorOptions.map((c) => (
              <option key={c.hex} value={c.hex.toUpperCase()}>
                {c.displayKey}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
