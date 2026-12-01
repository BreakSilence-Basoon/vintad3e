export type GarmentKind = 'short' | 'long' | 'women-short' | 'women-long' | 'hoodie' | 'zip-hoodie';
export type GarmentSize = 'M' | 'L' | 'XL' | 'F';

type Measurements = { shoulder: number; sleeve: number; chest: number; length: number };
type SizeTable = Partial<Record<GarmentSize, Measurements>>;

// Local source sheets and order-to-store size mapping are in reference-private/alibaba/.
// LT01 specifies full chest in cm. The viewer takes half chest, as on the storefront.
const lt01: Record<'S' | '2XL' | '3XL', Measurements> = {
  S: { shoulder: 41, sleeve: 57, chest: 96 / 2, length: 66 },
  '2XL': { shoulder: 49, sleeve: 61, chest: 112 / 2, length: 74 },
  '3XL': { shoulder: 51, sleeve: 62, chest: 116 / 2, length: 76 },
};

// The 1012T M chart says "Chest 80". The storefront independently gives half chest 40.
const womenShortM = { shoulder: 35, sleeve: 13.5, chest: 40, length: 53 };

export const garmentDimensions: Record<GarmentKind, SizeTable> = {
  long: { M: lt01.S, L: lt01['2XL'], XL: lt01['3XL'] },
  'women-short': { F: womenShortM },
  // TS0001 has a measuring diagram without numeric rows. These are the storefront rows.
  short: {
    M: { shoulder: 47, sleeve: 20, chest: 50, length: 67 },
    L: { shoulder: 50, sleeve: 21, chest: 53, length: 70 },
    XL: { shoulder: 56, sleeve: 23, chest: 59, length: 76 },
  },
  // The supplier evidence for these three does not establish an ordered size row.
  'women-long': { F: { shoulder: 38, sleeve: 59, chest: 40, length: 54 } },
  hoodie: { F: { shoulder: 65, sleeve: 56, chest: 63, length: 66 } },
  'zip-hoodie': { F: { shoulder: 49, sleeve: 63, chest: 51, length: 65 } },
};
