// Fixed photographic estimates in the same nominal centimetre scale as the garment.
// Width is the ink extent after removing blank margins. EYES is a repeat-scale estimate.
// See PRINT-REFERENCE.md for the reference sizes, uncertainty and plate-size status.
export type PrintProfile = {width:number;aspect:number;uv:[number,number,number,number]};
export const printProfiles:Record<string,PrintProfile> = {
  'eyes': { width: 51.5, aspect: 1.0000, uv: [0, 0, 1, 1] },
  'original-logo': { width: 9.5, aspect: 1.3794, uv: [0.06333, 0.18333, 0.945, 0.8225] },
  'open-ear': { width: 36.5, aspect: 1.4724, uv: [0.01417, 0.14917, 0.99333, 0.81417] },
  'clothes-pile': { width: 37.3, aspect: 1.1358, uv: [0.03, 0.12, 0.97083, 0.94833] },
  'find-somewhere': { width: 35.5, aspect: 1.9646, uv: [0.03333, 0.2425, 0.95833, 0.71333] },
  'play-and-dress': { width: 32.4, aspect: 1.9484, uv: [0.05917, 0.045, 0.94083, 0.95] },
  'doodle-1': { width: 54.3, aspect: 1.3792, uv: [0.02583, 0.02635, 0.9775, 0.9748] },
  'doodle-2': { width: 54.9, aspect: 1.3665, uv: [0.02, 0.03333, 0.98, 0.97] },
  'doodle-3': { width: 44.5, aspect: 0.8021, uv: [0.0125, 0.04167, 0.95833, 0.985] },
  'open-ear-2tone': { width: 39.4, aspect: 1.1975, uv: [0.00648, 0.03611, 1, 0.86574] },
  'loft-floor-plan': { width: 53.3, aspect: 1.0886, uv: [0.05083, 0.05833, 0.9725, 0.905] },
  'sade': { width: 38.1, aspect: 0.7115, uv: [0.11905, 0, 0.83442, 0.77417] },
  'steve-lacy': { width: 21.2, aspect: 0.5112, uv: [0.28896, 0, 0.70996, 0.63417] },
  'daniel-caesar': { width: 44.8, aspect: 0.8202, uv: [0.07792, 0, 0.92208, 0.7925] },
  'frank-ocean': { width: 51.3, aspect: 0.9292, uv: [0, 0, 0.9513, 0.78833] },
  'mac-miller': { width: 39, aspect: 0.7465, uv: [0.12229, 0, 0.87771, 0.77917] },
  'lauryn-hill': { width: 38.9, aspect: 0.7726, uv: [0.11472, 0, 0.90152, 0.78417] },
};
