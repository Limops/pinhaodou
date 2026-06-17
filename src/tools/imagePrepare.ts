import {
  ImageAdjustParams,
  applyAdjustmentsToImageData,
  isDefaultImageAdjust,
} from '@core/utils/imageAdjustUtils';

export interface ImageToolTransform {
  flipH: boolean;
  flipV: boolean;
  rotation: 0 | 90 | 180 | 270;
}

export const DEFAULT_IMAGE_TOOL_TRANSFORM: ImageToolTransform = {
  flipH: false,
  flipV: false,
  rotation: 0,
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

/** 翻转 / 旋转 / 色调调整 → 像素化前的源图 */
export async function prepareSourceImage(
  src: string,
  transform: ImageToolTransform,
  adjust: ImageAdjustParams,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImage(src);
  const { rotation, flipH, flipV } = transform;
  const swapped = rotation === 90 || rotation === 270;
  const cw = swapped ? img.height : img.width;
  const ch = swapped ? img.width : img.height;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');

  ctx.translate(cw / 2, ch / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  const dw = swapped ? img.height : img.width;
  const dh = swapped ? img.width : img.height;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);

  if (!isDefaultImageAdjust(adjust)) {
    const imageData = ctx.getImageData(0, 0, cw, ch);
    applyAdjustmentsToImageData(imageData, adjust);
    ctx.putImageData(imageData, 0, 0);
  }

  return { dataUrl: canvas.toDataURL('image/png'), width: cw, height: ch };
}
