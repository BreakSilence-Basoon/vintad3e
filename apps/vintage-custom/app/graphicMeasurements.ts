import { graphics } from './graphics';

/** Evidence only. A missing value is not a zero or a default print size. */
export type GraphicMeasurement = {
  graphicId: string;
  status: 'unverified';
  printWidthMm: null;
  printHeightMm: null;
  reason: string;
  sourceUrl: string | null;
  visualEstimate: {
    imageWidthPx: 800;
    imageHeightPx: 1000;
    graphicWidthPx: number;
    garmentWidthPx: number;
    visibleHeightPx: number;
    widthRatio: number;
    productOptionsObserved: string[];
    photographedSize: null;
    garment: 'short' | 'long';
    side: 'unverified';
    inkTouchesHem: boolean;
    uncertainty: string;
    suitableForProduction: false;
  } | null;
  observation?: {
    product: string;
    productUrl: string;
    imageUrl: string;
    productSize: string;
    photographedSize: null;
    graphicVisibleWidthPxApprox: number;
    garmentWidthAtSameHeightPxApprox: number;
    visibleWidthRatioApprox: number;
    visibleGraphicHeightPxApprox: number;
    uncertainty: string;
    suitableForProduction: false;
  };
};

const productIds: Record<string, string> = {
  'open-ear-2tone': '209879', 'original-logo': '197413', 'doodle-1': '201628',
  'doodle-2': '201629', 'doodle-3': '201630', 'loft-floor-plan': '210318',
  'find-somewhere': '197414', 'open-ear': '197412', 'clothes-pile': '197411',
  'play-and-dress': '197415', eyes: '218356', 'lauryn-hill': '196367',
  sade: '201633', 'daniel-caesar': '201631', 'mac-miller': '196366',
  'frank-ocean': '196368', 'steve-lacy': '201632',
};

// Coarse visual observations of each product's 800×1000 official main image, not print dimensions.
// Tuple: visible ink width, body width at about that height, visible ink height, hem clipped.
const visual: Record<string, [number, number, number, boolean]> = {
  'open-ear-2tone': [370, 446, 330, false],
  'original-logo': [92, 472, 62, false],
  'doodle-1': [460, 490, 364, false],
  'doodle-2': [498, 514, 336, false],
  'doodle-3': [492, 500, 546, false],
  'find-somewhere': [334, 490, 198, false],
  'open-ear': [348, 482, 258, false],
  'clothes-pile': [340, 492, 286, false],
  'play-and-dress': [312, 496, 160, false],
  'lauryn-hill': [368, 504, 484, true],
  sade: [380, 504, 516, true],
  'daniel-caesar': [384, 478, 490, true],
  'mac-miller': [358, 464, 466, true],
  'frank-ocean': [430, 458, 454, true],
  'steve-lacy': [198, 500, 400, true],
};

export const graphicMeasurements: GraphicMeasurement[] = graphics.map((graphic) => ({
  graphicId: graphic.id,
  status: 'unverified',
  printWidthMm: null,
  printHeightMm: null,
  reason: graphic.id === 'sade'
    ? '여성 반팔 F 상품의 평치 사진은 있으나 촬영 개체의 사이즈 표기와 인쇄판의 실제 경계·치수는 확인되지 않았다.'
    : '해당 그래픽의 인쇄판 치수와 촬영 개체의 사이즈·실측을 연결할 근거가 확인되지 않았다.',
  sourceUrl: productIds[graphic.id] ? `https://break-silence.com/product/${productIds[graphic.id]}` : null,
  visualEstimate: visual[graphic.id] ? {
    imageWidthPx: 800 as const,
    imageHeightPx: 1000 as const,
    graphicWidthPx: visual[graphic.id][0],
    garmentWidthPx: visual[graphic.id][1],
    visibleHeightPx: visual[graphic.id][2],
    widthRatio: Math.round(100 * visual[graphic.id][0] / visual[graphic.id][1]) / 100,
    productOptionsObserved: graphic.id === 'doodle-2' ? ['L', 'XL'] : ['M', 'L', 'XL'],
    photographedSize: null,
    garment: graphic.id === 'open-ear-2tone' ? 'long' as const : 'short' as const,
    side: 'unverified' as const,
    inkTouchesHem: visual[graphic.id][3],
    uncertainty: '상품 대표 사진을 축소해 육안으로 판독한 대략값. 폭과 높이 경계별 약 ±20~40px 이상이며, 접힘·원근·망점 및 몸판 경계에 따라 달라짐. 사진 촬영 사이즈는 미확인. 옵션은 판매 옵션일 뿐 사진의 사이즈가 아님.',
    suitableForProduction: false as const,
  } : null,
  ...(graphic.id === 'sade' ? {
    observation: {
      product: 'Artist series; Sade women',
      productUrl: 'https://break-silence.com/product/216094',
      imageUrl: 'https://shop-kr.break-silence.com/web/upload/detail/SADE%200521%20KR.png',
      productSize: 'F (상품 치수표)',
      photographedSize: null,
      graphicVisibleWidthPxApprox: 340,
      garmentWidthAtSameHeightPxApprox: 450,
      visibleWidthRatioApprox: 0.76,
      visibleGraphicHeightPxApprox: 490,
      uncertainty: '710px 원본의 평치 사진을 육안 판독한 대략값(가로 양쪽 각 ±15px, 높이 ±15px). 인쇄가 밑단에서 잘려 전체 높이는 알 수 없다. 촬영 개체의 F 표기는 사진에 없음. 주름·원근·잉크 망점 때문에 판 치수로 환산 불가.',
      suitableForProduction: false as const,
    },
  } : {}),
}));
