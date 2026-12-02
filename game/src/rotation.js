// Trellis & Trowel v3 — Crop Rotation & Botanical Family Soil Memory.
// Tracks each plot's previous botanical family so rotating Root -> Vine -> Flower -> Herb -> Brassica
// restores living soil vigor (+20% yield/fertility bonus) while repeating the same family tires the loam.

import { CROP_BY_ID } from './crops.js';

export const BOTANICAL_FAMILIES = {
  root: { id: 'root', label: 'Root', badge: 'Root', color: '#d46b2c' },
  vine: { id: 'vine', label: 'Vine & Fruit', badge: 'Vine', color: '#c93832' },
  flower: { id: 'flower', label: 'Pollinator Bloom', badge: 'Bloom', color: '#e39a1c' },
  herb: { id: 'herb', label: 'Aromatic Herb', badge: 'Herb', color: '#7b54b8' },
  brassica: { id: 'brassica', label: 'Winter Greens', badge: 'Green', color: '#3b8456' },
};

/**
 * Evaluate soil rotation harmony when planting `cropId` into a plot whose last harvested
 * family was `lastFamily`. Returns bonus multiplier, fertility delta, and a crisp label.
 */
export function evaluateCropRotation(lastFamily, cropId) {
  const spec = CROP_BY_ID[cropId];
  if (!spec || !lastFamily) {
    return { status: 'fresh', valueMult: 1, fertilityDelta: 0, note: null };
  }
  if (lastFamily === spec.family) {
    return {
      status: 'repeat',
      valueMult: 0.9,
      fertilityDelta: -8,
      note: `Same family (${BOTANICAL_FAMILIES[spec.family]?.badge}) · Rotate for bonus`,
    };
  }
  // Legumes/vines & flowers/herbs following roots or brassicas give the richest rotation synergy
  const nitrogenBoost = (lastFamily === 'vine' || spec.family === 'flower' || spec.family === 'herb') ? 10 : 6;
  return {
    status: 'rotated',
    valueMult: 1.2,
    fertilityDelta: nitrogenBoost,
    note: `Rotated Soil +20% (${BOTANICAL_FAMILIES[lastFamily]?.badge} → ${BOTANICAL_FAMILIES[spec.family]?.badge})`,
  };
}
