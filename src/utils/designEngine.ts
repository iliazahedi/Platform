import type {
  CustomPosterTemplate,
  CustomTemplateStyleProfile,
  TemplateBoxRect,
  TemplateTextRegion,
} from './posterConfig';

export interface PosterReferenceAnalysis {
  summary: string;
  confidence: number;
  backgroundColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  mood: string;
  titleRect: TemplateBoxRect;
  photoRects: TemplateBoxRect[];
  additionalTextRegions: TemplateTextRegion[];
  styleProfile: Partial<CustomTemplateStyleProfile>;
  warnings: string[];
}

export interface PosterLayoutAlternative {
  id: 'faithful' | 'hero' | 'grid' | 'editorial';
  name: string;
  description: string;
  titleRect: TemplateBoxRect;
  photoRects: TemplateBoxRect[];
  additionalTextRegions: TemplateTextRegion[];
}

const safeRect = (rect: TemplateBoxRect): TemplateBoxRect => {
  const width = Math.max(4, Math.min(96, Number(rect.width) || 20));
  const height = Math.max(3, Math.min(96, Number(rect.height) || 10));
  return {
    x: Math.max(0, Math.min(100 - width, Number(rect.x) || 0)),
    y: Math.max(0, Math.min(100 - height, Number(rect.y) || 0)),
    width,
    height,
    radius: Math.max(0, Math.min(50, Number(rect.radius) || 0)),
  };
};

function gridRects(count: number, top: number, bottom: number, radius = 12): TemplateBoxRect[] {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 9, y: top, width: 82, height: bottom - top, radius }];
  const columns = count === 2 ? 2 : 2;
  const rows = Math.ceil(count / columns);
  const gapX = 3;
  const gapY = 2.4;
  const cellWidth = (84 - gapX * (columns - 1)) / columns;
  const cellHeight = (bottom - top - gapY * (rows - 1)) / rows;
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    return {
      x: 8 + col * (cellWidth + gapX),
      y: top + row * (cellHeight + gapY),
      width: cellWidth,
      height: cellHeight,
      radius,
    };
  });
}

function withFooterRegions(
  regions: TemplateTextRegion[],
  startY: number,
  width = 84,
): TemplateTextRegion[] {
  if (!regions.length) return [];
  const safeRegions = regions.slice(0, 5);
  const rowGap = safeRegions.length > 1 ? 0.4 : 0;
  const availableHeight = Math.max(4, 99 - startY);
  const rowHeight = Math.min(7, Math.max(2.8, (availableHeight - rowGap * (safeRegions.length - 1)) / safeRegions.length));
  return safeRegions.map((region, index) => ({
    ...region,
    x: 8,
    y: startY + index * (rowHeight + rowGap),
    width,
    height: rowHeight,
    radius: region.radius ?? 6,
  }));
}

/** Create four actionable, non-overlapping layout directions from one visual analysis. */
export function buildPosterLayoutAlternatives(
  analysis: PosterReferenceAnalysis,
): PosterLayoutAlternative[] {
  const sourcePhotos = (analysis.photoRects ?? []).slice(0, 5).map(safeRect);
  const photos = sourcePhotos.length ? sourcePhotos : [
    { x: 10, y: 34, width: 80, height: 32, radius: 14 },
  ];
  const regions = (analysis.additionalTextRegions ?? []).slice(0, 5);
  const faithful: PosterLayoutAlternative = {
    id: 'faithful',
    name: 'وفادار به نمونه',
    description: 'حفظ نزدیک چیدمان تشخیص‌داده‌شده از پوستر مرجع.',
    titleRect: safeRect(analysis.titleRect),
    photoRects: photos,
    additionalTextRegions: regions.map((r) => ({ ...r, ...safeRect(r) })),
  };

  const heroPhotos: TemplateBoxRect[] = photos.length === 1
    ? [{ x: 9, y: 27, width: 82, height: 48, radius: 16 }]
    : [
        { x: 8, y: 25, width: 84, height: 31, radius: 16 },
        ...gridRects(photos.length - 1, 59, 81, 12),
      ];
  const hero: PosterLayoutAlternative = {
    id: 'hero',
    name: 'تصویر قهرمان',
    description: 'یک تصویر اصلی بزرگ در مرکز و تصاویر مکمل در ردیف پایین.',
    titleRect: { x: 8, y: 5, width: 84, height: 16, radius: 14 },
    photoRects: heroPhotos.slice(0, 5),
    additionalTextRegions: withFooterRegions(regions, 84),
  };

  const gridBottom = regions.length ? 76 : 94;
  const grid: PosterLayoutAlternative = {
    id: 'grid',
    name: 'شبکه منظم',
    description: 'عنوان واضح در بالا، تصاویر هم‌اندازه و فضای مشخص برای اطلاعات پایین پوستر.',
    titleRect: { x: 8, y: 5, width: 84, height: 15, radius: 12 },
    photoRects: gridRects(photos.length, 23, gridBottom, 12),
    additionalTextRegions: withFooterRegions(regions, 80),
  };

  let editorialPhotos: TemplateBoxRect[];
  if (photos.length <= 1) {
    editorialPhotos = [{ x: 8, y: 34, width: 84, height: 43, radius: 4 }];
  } else {
    const sideCount = photos.length - 1;
    const sideGap = 1.8;
    const sideHeight = Math.max(7, (43 - sideGap * (sideCount - 1)) / sideCount);
    editorialPhotos = [
      { x: 8, y: 31, width: 54, height: 46, radius: 4 },
      ...Array.from({ length: sideCount }, (_, i) => ({
        x: 65,
        y: 31 + i * (sideHeight + sideGap),
        width: 27,
        height: sideHeight,
        radius: 4,
      })),
    ];
  }
  const editorial: PosterLayoutAlternative = {
    id: 'editorial',
    name: 'مجله‌ای / تحریریه',
    description: 'ترکیب تصویر اصلی با تصاویر فرعی باریک و تایپوگرافی خلوت.',
    titleRect: { x: 8, y: 6, width: 84, height: 19, radius: 4 },
    photoRects: editorialPhotos.slice(0, 5),
    additionalTextRegions: withFooterRegions(regions, 82),
  };

  return [faithful, hero, grid, editorial];
}

const validColor = (value: string, fallback: string) =>
  /^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback;

/** Generates a lightweight editable SVG artboard background using the palette detected by AI. */
export function createPosterBackgroundSvg(
  analysis: PosterReferenceAnalysis,
  width: number,
  height: number,
): string {
  const bg = validColor(analysis.backgroundColor, '#0B1530');
  const primary = validColor(analysis.primaryColor, '#183B72');
  const secondary = validColor(analysis.secondaryColor, '#E8EDF5');
  const accent = validColor(analysis.accentColor, '#F4B82A');
  const safeWidth = Math.max(320, Math.min(5000, Math.round(width || 1024)));
  const safeHeight = Math.max(480, Math.min(7000, Math.round(height || 1536)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${safeWidth}" height="${safeHeight}" viewBox="0 0 ${safeWidth} ${safeHeight}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${primary}"/></linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${accent}" stop-opacity=".88"/><stop offset="1" stop-color="${accent}" stop-opacity=".12"/></linearGradient>
    <pattern id="grid" width="${Math.round(safeWidth / 26)}" height="${Math.round(safeWidth / 26)}" patternUnits="userSpaceOnUse"><path d="M ${Math.round(safeWidth / 26)} 0 L 0 0 0 ${Math.round(safeWidth / 26)}" fill="none" stroke="${secondary}" stroke-opacity=".08" stroke-width="1"/></pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>
  <rect width="100%" height="100%" fill="url(#grid)"/>
  <circle cx="${Math.round(safeWidth * .92)}" cy="${Math.round(safeHeight * .08)}" r="${Math.round(safeWidth * .26)}" fill="${accent}" opacity=".09"/>
  <circle cx="${Math.round(safeWidth * .04)}" cy="${Math.round(safeHeight * .84)}" r="${Math.round(safeWidth * .34)}" fill="${secondary}" opacity=".055"/>
  <path d="M 0 ${Math.round(safeHeight * .22)} Q ${Math.round(safeWidth * .38)} ${Math.round(safeHeight * .18)} ${safeWidth} ${Math.round(safeHeight * .28)} L ${safeWidth} ${Math.round(safeHeight * .31)} Q ${Math.round(safeWidth * .5)} ${Math.round(safeHeight * .23)} 0 ${Math.round(safeHeight * .27)} Z" fill="url(#accent)" opacity=".72"/>
  <path d="M 0 ${Math.round(safeHeight * .94)} Q ${Math.round(safeWidth * .54)} ${Math.round(safeHeight * .86)} ${safeWidth} ${Math.round(safeHeight * .94)} L ${safeWidth} ${safeHeight} L 0 ${safeHeight} Z" fill="${bg}" opacity=".42"/>
  <rect x="${Math.round(safeWidth * .035)}" y="${Math.round(safeHeight * .025)}" width="${Math.round(safeWidth * .93)}" height="${Math.round(safeHeight * .95)}" rx="${Math.round(safeWidth * .018)}" fill="none" stroke="${accent}" stroke-opacity=".32" stroke-width="${Math.max(2, Math.round(safeWidth * .002))}"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function buildCustomTemplateFromAnalysis(
  name: string,
  analysis: PosterReferenceAnalysis,
  alternative: PosterLayoutAlternative,
  width: number,
  height: number,
): CustomPosterTemplate {
  return {
    id: `reconstructed-${Date.now()}`,
    name: name.trim() || 'قالب بازسازی‌شده هوشمند',
    backgroundSrc: createPosterBackgroundSvg(analysis, width, height),
    naturalWidth: width,
    naturalHeight: height,
    textRect: safeRect(alternative.titleRect),
    photoRects: alternative.photoRects.map(safeRect),
    showTextBox: true,
    additionalTextRegions: alternative.additionalTextRegions.map((region) => ({
      ...region,
      ...safeRect(region),
    })),
    styleProfile: analysis.styleProfile,
    analysisSummary: `${analysis.summary} · چیدمان: ${alternative.name}`,
    analysisConfidence: analysis.confidence,
  };
}
