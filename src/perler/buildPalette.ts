import {
  PaletteColor,
  hexToRgb,
} from '@core/utils/pixelation';
import { getMardToHexMapping, convertPaletteToColorSystem, ColorSystem } from '@core/utils/colorSystemUtils';
import { buildSelectionsForKit, PaletteKitId } from '@core/utils/palettePresets';
import { PaletteSelections } from '@core/utils/localStorageUtils';

const mardToHexMapping = getMardToHexMapping();

export const fullBeadPalette: PaletteColor[] = Object.entries(mardToHexMapping)
  .map(([mardKey, hex]) => {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    return { key: hex, hex, rgb };
  })
  .filter((color): color is PaletteColor => color !== null);

export function buildActivePalette(
  paletteKit: PaletteKitId,
  customSelections: PaletteSelections,
  excludedHexKeys: Set<string>,
  colorSystem: ColorSystem,
): PaletteColor[] {
  const allHexValues = fullBeadPalette.map((c) => c.hex.toUpperCase());
  const hasAnySelection = Object.values(customSelections).some(Boolean);
  const effectiveSelections = hasAnySelection
    ? customSelections
    : buildSelectionsForKit(paletteKit, allHexValues);

  const filtered = fullBeadPalette.filter((color) => {
    const hex = color.hex.toUpperCase();
    return effectiveSelections[hex] && !excludedHexKeys.has(hex);
  });

  return convertPaletteToColorSystem(filtered, colorSystem);
}
