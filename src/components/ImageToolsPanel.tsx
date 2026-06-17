import { ImageAdjustParams } from '@core/utils/imageAdjustUtils';

interface ImageToolsPanelProps {
  busy: boolean;
  adjust: ImageAdjustParams;
  onAdjustChange: (next: ImageAdjustParams) => void;
}

const SLIDERS: {
  key: keyof Pick<ImageAdjustParams, 'brightness' | 'contrast' | 'saturation' | 'temperature'>;
  label: string;
  id: string;
}[] = [
  { key: 'brightness', label: '亮度', id: 'imgBrightness' },
  { key: 'contrast', label: '对比度', id: 'imgContrast' },
  { key: 'saturation', label: '饱和度', id: 'imgSaturation' },
  { key: 'temperature', label: '色温', id: 'imgTemperature' },
];

export default function ImageToolsPanel({ busy, adjust, onAdjustChange }: ImageToolsPanelProps) {
  return (
    <section className="rail-block rail-block--compact">
      <p className="rail-eyebrow">图像调整</p>
      <div className="rail-slider-grid">
        {SLIDERS.map((item) => (
          <div key={item.key} className="field field--compact">
            <label htmlFor={item.id}>
              {item.label}
              <span className="value">{adjust[item.key]}</span>
            </label>
            <input
              id={item.id}
              type="range"
              min={-100}
              max={100}
              step={1}
              value={adjust[item.key]}
              disabled={busy}
              onChange={(e) => onAdjustChange({ ...adjust, [item.key]: Number(e.target.value) })}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
