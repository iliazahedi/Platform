export type BuiltinPosterTemplateId =
  | 'classic-triple-frames'
  | 'university-icpc'
  | 'corporate-blue-gold'
  | 'editorial'
  | 'contest-dark'
  | 'swiss-grid';

export type PosterTemplateId = BuiltinPosterTemplateId | string;

export interface TemplateBoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

export interface TemplateTextRegion extends TemplateBoxRect {
  id: string;
  label: string;
  text: string;
  fontSize: number;
  color: string;
  bgColor: string;
  textAlign?: PosterTextAlign;
}

export interface CustomTemplateStyleProfile {
  titleFontFamily: PosterFontId;
  subtitleFontFamily: PosterFontId;
  titleFontSize: number;
  subtitleFontSize: number;
  titleWeight: 500 | 700 | 900;
  subtitleWeight: 400 | 500 | 700;
  titleColor: string;
  subtitleColor: string;
  textAlign: PosterTextAlign;
  lineHeight: number;
  titleSubtitleGap: number;
  verticalOffset: number;
  textShadow: PosterTextShadow;
  showSubtitle: boolean;
}

export interface CustomPosterTemplate {
  id: string;
  name: string;
  backgroundSrc: string;
  naturalWidth: number;
  naturalHeight: number;
  textRect: TemplateBoxRect;
  photoRects: TemplateBoxRect[];
  showTextBox: boolean;
  /** AI-detected secondary editable text areas, converted into normal poster layers on activation. */
  additionalTextRegions?: TemplateTextRegion[];
  /** Suggested typography settings inferred from the uploaded template. */
  styleProfile?: Partial<CustomTemplateStyleProfile>;
  analysisSummary?: string;
  analysisConfidence?: number;
}

export type CustomTemplatePresetId = 'hero-top' | 'two-frame' | 'five-frame';

export type PosterAccentId = 'icpc-cobalt' | 'olympiad-gold' | 'crimson-edge' | 'emerald-ac';

export type ImageResolution = '1K' | '2K' | '4K';

export type ExportFormat = 'png' | 'jpeg' | 'webp';

export type AspectRatioOption = '2:3' | '3:4' | '4:3' | '1:1' | '16:9' | '9:16';

export type PosterOverlayType = 'text' | 'qr' | 'logo';

export interface PosterOverlay {
  id: string;
  type: PosterOverlayType;
  x: number;
  y: number;
  width: number;
  opacity: number;
  rotation: number;
  text?: string;
  fontFamily?: PosterFontId;
  fontSize?: number;
  color?: string;
  bgColor?: string;
  borderColor?: string;
  radius?: number;
  qrValue?: string;
  qrColor?: string;
  qrBgColor?: string;
  qrLabel?: string;
  imageSrc?: string;
  label?: string;
  sourceTemplateId?: string;
  fontWeight?: 400 | 500 | 700 | 900;
  textAlign?: PosterTextAlign;
  lineHeight?: number;
  padding?: number;
  shadow?: boolean;
}

export interface LabPhoto {
  id: string;
  src: string;
  originalSrc?: string;
  title: string;
  caption: string;
}

export interface PhotoAdjustments {
  zoom: number;
  panX: number;
  panY: number;
  brightness: number;
  contrast: number;
  saturate: number;
  rotation: number;
}

export interface PosterPhotoSlot {
  id: string;
  label: string;
  src: string;
  originalSrc?: string;
  adjustments: PhotoAdjustments;
}

export type PosterFontId =
  | 'vazirmatn'
  | 'lalezar'
  | 'ibm-plex'
  | 'rubik'
  | 'noto-naskh'
  | 'amiri';

export type PosterTextAlign = 'right' | 'center' | 'left';
export type PosterTextShadow = 'none' | 'soft' | 'strong';

export interface BlueSectionTextSettings {
  titleFontFamily: PosterFontId;
  subtitleFontFamily: PosterFontId;
  titleFontSize: number;
  subtitleFontSize: number;
  titleWeight: 500 | 700 | 900;
  subtitleWeight: 400 | 500 | 700;
  titleColor: string;
  subtitleColor: string;
  textAlign: PosterTextAlign;
  lineHeight: number;
  titleSubtitleGap: number;
  verticalOffset: number;
  textShadow: PosterTextShadow;
  showSubtitle: boolean;
}

export const POSTER_FONT_OPTIONS: Array<{
  id: PosterFontId;
  label: string;
  shortLabel: string;
  cssFamily: string;
  canvasName: string;
}> = [
  {
    id: 'vazirmatn',
    label: 'وزیرمتن (مدرن و رسمی)',
    shortLabel: 'وزیرمتن',
    cssFamily: '"Vazirmatn", sans-serif',
    canvasName: 'Vazirmatn',
  },
  {
    id: 'lalezar',
    label: 'لاله‌زار (تیتر پوستری)',
    shortLabel: 'لاله‌زار',
    cssFamily: '"Lalezar", "Vazirmatn", sans-serif',
    canvasName: 'Lalezar',
  },
  {
    id: 'ibm-plex',
    label: 'آی‌بی‌ام پلکس (مهندسی)',
    shortLabel: 'پلکس مهندسی',
    cssFamily: '"IBM Plex Sans Arabic", "Vazirmatn", sans-serif',
    canvasName: 'IBM Plex Sans Arabic',
  },
  {
    id: 'rubik',
    label: 'روبیک (هندسی و نرم)',
    shortLabel: 'روبیک',
    cssFamily: '"Rubik", "Vazirmatn", sans-serif',
    canvasName: 'Rubik',
  },
  {
    id: 'noto-naskh',
    label: 'نوتو نسخ (دانشگاهی)',
    shortLabel: 'نسخ دانشگاهی',
    cssFamily: '"Noto Naskh Arabic", "Vazirmatn", sans-serif',
    canvasName: 'Noto Naskh Arabic',
  },
  {
    id: 'amiri',
    label: 'امیری (کلاسیک)',
    shortLabel: 'امیری کلاسیک',
    cssFamily: '"Amiri", "Vazirmatn", serif',
    canvasName: 'Amiri',
  },
];

export const DEFAULT_TEXT_SETTINGS: BlueSectionTextSettings = {
  titleFontFamily: 'vazirmatn',
  subtitleFontFamily: 'vazirmatn',
  titleFontSize: 39,
  subtitleFontSize: 18.5,
  titleWeight: 900,
  subtitleWeight: 500,
  titleColor: '#FFFFFF',
  subtitleColor: '#FDE68A',
  textAlign: 'center',
  lineHeight: 1.45,
  titleSubtitleGap: 10,
  verticalOffset: 0,
  textShadow: 'none',
  showSubtitle: true,
};

export interface UniversityTemplateSettings {
  universityTitle: string;
  facultyTitle: string;
  universityLogoSrc: string;
  universityLogoLabel: string;
  showUniversityLogoBox: boolean;
  showIcpcHeaderLogo: boolean;
  plaqueTitle: string;
  eventHighlight: string;
  showHighlightLines: boolean;
  instructorText: string;
  showInstructorBadge: boolean;
  showCenterIcon: boolean;
  footerHeadline: string;
  footerHighlight: string;
  footerSubtitle: string;
  showFooterIcons: boolean;
  navyColor: string;
  goldColor: string;
  dividerColor: string;
  dividerWidth: number;
}

export const UNIVERSITY_COLOR_PRESETS: Array<{
  id: string;
  name: string;
  navyColor: string;
  goldColor: string;
}> = [
  { id: 'mazandaran-navy', name: 'سرمه‌ای و طلایی اصلی', navyColor: '#0B1F4D', goldColor: '#F4B82A' },
  { id: 'cobalt-gold', name: 'آبی کوبالت ICPC', navyColor: '#172554', goldColor: '#FBBF24' },
  { id: 'midnight-cyan', name: 'سرمه‌ای و فیروزه‌ای', navyColor: '#0F172A', goldColor: '#38BDF8' },
  { id: 'crimson-gold', name: 'زرشکی دانشگاهی', navyColor: '#4C0519', goldColor: '#FBBF24' },
  { id: 'emerald-gold', name: 'سبز المپیادی', navyColor: '#064E3B', goldColor: '#FBBF24' },
];

export const DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS: UniversityTemplateSettings = {
  universityTitle: 'دانشگاه ملی مهارت مازندران',
  facultyTitle: 'دانشکده فنی امام محمد باقر (ع) ساری',
  universityLogoSrc: '',
  universityLogoLabel: 'لوگوی دانشگاه',
  showUniversityLogoBox: true,
  showIcpcHeaderLogo: true,
  plaqueTitle: 'کلاس آمادگی برای مسابقه',
  eventHighlight: 'ICPC',
  showHighlightLines: true,
  instructorText: 'با تدریس: دکتر مهدی یزدانی',
  showInstructorBadge: true,
  showCenterIcon: true,
  footerHeadline: 'آمادگی، تمرین،',
  footerHighlight: 'موفقیت',
  footerSubtitle: 'در بزرگترین رقابت برنامه‌نویسی دانشجویی جهان',
  showFooterIcons: true,
  navyColor: '#0B1F4D',
  goldColor: '#F4B82A',
  dividerColor: '#FFFFFF',
  dividerWidth: 10,
};

export interface UniversityCollageRect {
  left: number; // percentage 0..100
  top: number; // percentage 0..100
  width: number; // percentage 0..100
  height: number; // percentage 0..100
  label: string;
}

export const UNIVERSITY_COLLAGE_RECTS: UniversityCollageRect[] = [
  { left: 0, top: 8.4, width: 56.45, height: 26.7, label: 'جای عکس ۱' },
  { left: 56.45, top: 8.4, width: 43.55, height: 26.7, label: 'جای عکس ۲' },
  { left: 55.3, top: 35.1, width: 44.7, height: 32.4, label: 'جای عکس ۳' },
  { left: 0, top: 46.5, width: 55.3, height: 37.7, label: 'جای عکس ۴' },
  { left: 55.3, top: 67.5, width: 44.7, height: 16.7, label: 'جای عکس ۵' },
];

export type ClassicTripleHeaderMode = 'text' | 'logo' | 'photo' | 'empty';

export interface ClassicTripleTemplateSettings {
  headerMode: ClassicTripleHeaderMode;
  headerBadgeText: string;
  headerTitle: string;
  headerSubtitle: string;
  headerLogoSrc: string;
  headerTextColor: string;
  bannerTitle: string;
  bannerSubtitle: string;
  showBannerSubtitle: boolean;
  showGoldSideLines: boolean;
  footerText: string;
  showFooterText: boolean;
  footerTextColor: string;
}

export const DEFAULT_CLASSIC_TRIPLE_SETTINGS: ClassicTripleTemplateSettings = {
  headerMode: 'text',
  headerBadgeText: 'انجمن علمی مهندسی کامپیوتر',
  headerTitle: 'کلاس رفع اشکال و آمادگی مسابقه ICPC',
  headerSubtitle: 'تمرین حل مسائل الگوریتمی جهت موفقیت تیم‌ها در مسابقات اصلی',
  headerLogoSrc: '',
  headerTextColor: '#06235F',
  bannerTitle: 'کلاس رفع اشکال مسابقه ICPC',
  bannerSubtitle: 'آمادگی دانشجویان و تمرین حل مسائل الگوریتمی',
  showBannerSubtitle: true,
  showGoldSideLines: true,
  footerText: 'ثبت‌نام و اطلاعات بیشتر در کانال انجمن علمی مهندسی کامپیوتر',
  showFooterText: true,
  footerTextColor: '#E2E8F0',
};

export const CLASSIC_TRIPLE_TEMPLATE_SRC =
  '/assets/aistudio/_____________2x_a62b73c3.png';

export const CLASSIC_TRIPLE_HEADER_RECT = {
  left: 17.3,
  top: 1.35,
  width: 65.4,
  height: 17.7,
  radius: 24,
};

export const CLASSIC_TRIPLE_PHOTO_RECTS: Array<{
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
  label: string;
}> = [
  { left: 8.5, top: 33.92, width: 83.0, height: 17.0, radius: 16, label: 'جای عکس ۱' },
  { left: 8.5, top: 52.45, width: 83.0, height: 17.0, radius: 16, label: 'جای عکس ۲' },
  { left: 8.5, top: 71.02, width: 83.0, height: 17.0, radius: 16, label: 'جای عکس ۳' },
];

export interface PosterData {
  kicker: string;
  title: string;
  subtitle: string;
  goalText: string;
  topicsText: string;
  template: PosterTemplateId;
  accent: PosterAccentId;
  heroPhotoSrc: string;
  galleryPhotoSrcs: string[];
  showGalleryStrip: boolean;
  aiBackgroundUrl: string | null;
  photoSlots: PosterPhotoSlot[];
  textSettings: BlueSectionTextSettings;
  overlays?: PosterOverlay[];
  universityTemplate?: UniversityTemplateSettings;
  classicTripleTemplate?: ClassicTripleTemplateSettings;
}

export const DEFAULT_PHOTO_ADJUSTMENTS: PhotoAdjustments = {
  zoom: 1,
  panX: 0,
  panY: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  rotation: 0,
};

export const UPLOADED_LAB_PHOTOS: LabPhoto[] = [
  {
    id: 'team-debug',
    src: '/assets/aistudio/photo_2026-11-16_15-58-50_6dc550e6.jpg',
    title: 'همکاری تیمی و دیباگ روی یک سیستم',
    caption: 'تمرین حل مسئله دو نفره مطابق قوانین اصلی مسابقه ICPC',
  },
  {
    id: 'algo-notes',
    src: '/assets/aistudio/photo_2026-11-16_15-58-54_8d0d6173.jpg',
    title: 'طراحی و نوشتن الگوریتم روی کاغذ',
    caption: 'مدل‌سازی ریاضی و تحلیل پیچیدگی زمانی پیش از کدنویسی',
  },
  {
    id: 'class-session',
    src: '/assets/aistudio/photo_2026-11-16_16-02-25_ea5ea164.jpg',
    title: 'فضای هم‌فکری و رفع اشکال گروهی',
    caption: 'بررسی گام‌به‌گام ایده‌ها و خطاهای رایج در حل مسائل',
  },
  {
    id: 'lab-workstations',
    src: '/assets/aistudio/photo_2026-11-16_15-58-58_c7a3bd98.jpg',
    title: 'آزمایشگاه برنامه‌نویسی و تست کد',
    caption: 'شبیه‌سازی فضای کارگاه و بررسی تست‌کیس‌های مرزی',
  },
  {
    id: 'mentor-desk',
    src: '/assets/aistudio/photo_2026-11-16_15-58-46_70f9c11c.jpg',
    title: 'حضور مربی و راهنمایی مستقیم',
    caption: 'پاسخ به اشکالات الگوریتمی و بررسی راهکارهای بهینه',
  },
];

export const DEFAULT_PHOTO_SLOTS: PosterPhotoSlot[] = [
  {
    id: 'slot-1',
    label: 'کادر ۱ (بالا)',
    src: UPLOADED_LAB_PHOTOS[0].src,
    originalSrc: UPLOADED_LAB_PHOTOS[0].src,
    adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
  },
  {
    id: 'slot-2',
    label: 'کادر ۲ (زیر عنوان)',
    src: UPLOADED_LAB_PHOTOS[2].src,
    originalSrc: UPLOADED_LAB_PHOTOS[2].src,
    adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
  },
  {
    id: 'slot-3',
    label: 'کادر ۳ (میانی)',
    src: UPLOADED_LAB_PHOTOS[1].src,
    originalSrc: UPLOADED_LAB_PHOTOS[1].src,
    adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
  },
  {
    id: 'slot-4',
    label: 'کادر ۴ (پایین میانی)',
    src: UPLOADED_LAB_PHOTOS[4].src,
    originalSrc: UPLOADED_LAB_PHOTOS[4].src,
    adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
  },
  {
    id: 'slot-5',
    label: 'کادر ۵ (پایین)',
    src: UPLOADED_LAB_PHOTOS[3].src,
    originalSrc: UPLOADED_LAB_PHOTOS[3].src,
    adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
  },
];

export const DEFAULT_POSTER_DATA: PosterData = {
  kicker: 'انجمن علمی مهندسی کامپیوتر · کارگاه آمادگی مسابقات',
  title: 'کلاس رفع اشکال مسابقه ICPC',
  subtitle:
    'آمادگی بیشتر دانشجویان برای شرکت در این رویداد برنامه‌نویسی و تمرین حل مسائل الگوریتمی جهت موفقیت تیم‌ها در مسابقات اصلی',
  goalText:
    'تمرین هدفمند حل مسائل الگوریتمی، بررسی خطاهای متداول در پیاده‌سازی و تقویت هماهنگی تیم‌ها جهت موفقیت در مسابقات اصلی.',
  topicsText: [
    'تحلیل مسائل منتخب دوره‌های قبل',
    'برنامه‌نویسی پویا، گراف و حریصانه',
    'مدیریت زمان و کار تیمی با یک سیستم',
    'دیباگ تست‌کیس‌های مرزی و پیچیدگی',
  ].join('\n'),
  template: 'classic-triple-frames',
  accent: 'icpc-cobalt',
  heroPhotoSrc: UPLOADED_LAB_PHOTOS[0].src,
  galleryPhotoSrcs: [
    UPLOADED_LAB_PHOTOS[1].src,
    UPLOADED_LAB_PHOTOS[2].src,
    UPLOADED_LAB_PHOTOS[4].src,
  ],
  showGalleryStrip: true,
  aiBackgroundUrl: null,
  photoSlots: DEFAULT_PHOTO_SLOTS.map((slot) => ({
    ...slot,
    adjustments: { ...slot.adjustments },
  })),
  textSettings: { ...DEFAULT_TEXT_SETTINGS },
  overlays: [],
  universityTemplate: { ...DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS },
  classicTripleTemplate: { ...DEFAULT_CLASSIC_TRIPLE_SETTINGS },
};

export const ACCENT_PALETTES: Record<
  PosterAccentId,
  { name: string; primary: string; secondary: string; softBg: string; ring: string }
> = {
  'icpc-cobalt': {
    name: 'آبی المپیادی',
    primary: '#1D4ED8',
    secondary: '#D97706',
    softBg: '#EFF6FF',
    ring: '#3B82F6',
  },
  'olympiad-gold': {
    name: 'طلایی کلاسیک',
    primary: '#B45309',
    secondary: '#1D4ED8',
    softBg: '#FFFBEB',
    ring: '#F59E0B',
  },
  'crimson-edge': {
    name: 'زرشکی رقابتی',
    primary: '#BE123C',
    secondary: '#1E3A8A',
    softBg: '#FFF1F2',
    ring: '#F43F5E',
  },
  'emerald-ac': {
    name: 'سبز پذیرش (AC)',
    primary: '#047857',
    secondary: '#0369A1',
    softBg: '#ECFDF5',
    ring: '#10B981',
  },
};

export const MIN_PHOTO_ZOOM = 0.4;
export const MAX_PHOTO_ZOOM = 2.5;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function clampPhotoAdjustments(
  input: Partial<PhotoAdjustments>,
): PhotoAdjustments {
  const rawRot = typeof input.rotation === 'number' ? input.rotation : DEFAULT_PHOTO_ADJUSTMENTS.rotation;
  const normalizedRot = ((Math.round(rawRot / 90) * 90) % 360 + 360) % 360;

  return {
    zoom: clamp(Number(input.zoom ?? DEFAULT_PHOTO_ADJUSTMENTS.zoom), MIN_PHOTO_ZOOM, MAX_PHOTO_ZOOM),
    panX: clamp(Number(input.panX ?? DEFAULT_PHOTO_ADJUSTMENTS.panX), -50, 50),
    panY: clamp(Number(input.panY ?? DEFAULT_PHOTO_ADJUSTMENTS.panY), -50, 50),
    brightness: clamp(Number(input.brightness ?? DEFAULT_PHOTO_ADJUSTMENTS.brightness), 50, 160),
    contrast: clamp(Number(input.contrast ?? DEFAULT_PHOTO_ADJUSTMENTS.contrast), 50, 160),
    saturate: clamp(Number(input.saturate ?? DEFAULT_PHOTO_ADJUSTMENTS.saturate), 0, 180),
    rotation: normalizedRot,
  };
}

export function buildCssFilter(adj: PhotoAdjustments): string {
  return `brightness(${adj.brightness}%) contrast(${adj.contrast}%) saturate(${adj.saturate}%)`;
}

export function buildCssTransform(adj: PhotoAdjustments): string {
  return `translate(${adj.panX}%, ${adj.panY}%) scale(${adj.zoom}) rotate(${adj.rotation}deg)`;
}

const VALID_FONTS = new Set<PosterFontId>(POSTER_FONT_OPTIONS.map((f) => f.id));
const VALID_TITLE_WEIGHTS = new Set([500, 700, 900]);
const VALID_SUBTITLE_WEIGHTS = new Set([400, 500, 700]);

export function clampTextSettings(
  input?: Partial<BlueSectionTextSettings>,
): BlueSectionTextSettings {
  const src = input ?? {};
  const titleFontFamily: PosterFontId =
    src.titleFontFamily && VALID_FONTS.has(src.titleFontFamily)
      ? src.titleFontFamily
      : DEFAULT_TEXT_SETTINGS.titleFontFamily;
  const subtitleFontFamily: PosterFontId =
    src.subtitleFontFamily && VALID_FONTS.has(src.subtitleFontFamily)
      ? src.subtitleFontFamily
      : DEFAULT_TEXT_SETTINGS.subtitleFontFamily;

  const titleWeight = VALID_TITLE_WEIGHTS.has(Number(src.titleWeight))
    ? (Number(src.titleWeight) as 500 | 700 | 900)
    : DEFAULT_TEXT_SETTINGS.titleWeight;
  const subtitleWeight = VALID_SUBTITLE_WEIGHTS.has(Number(src.subtitleWeight))
    ? (Number(src.subtitleWeight) as 400 | 500 | 700)
    : DEFAULT_TEXT_SETTINGS.subtitleWeight;

  const textAlign: PosterTextAlign =
    src.textAlign === 'right' || src.textAlign === 'left' || src.textAlign === 'center'
      ? src.textAlign
      : DEFAULT_TEXT_SETTINGS.textAlign;

  const textShadow: PosterTextShadow =
    src.textShadow === 'none' || src.textShadow === 'soft' || src.textShadow === 'strong'
      ? src.textShadow
      : DEFAULT_TEXT_SETTINGS.textShadow;

  const isHex = (v: unknown): v is string =>
    typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

  return {
    titleFontFamily,
    subtitleFontFamily,
    titleFontSize: clamp(
      Number(src.titleFontSize ?? DEFAULT_TEXT_SETTINGS.titleFontSize),
      24,
      54,
    ),
    subtitleFontSize: clamp(
      Number(src.subtitleFontSize ?? DEFAULT_TEXT_SETTINGS.subtitleFontSize),
      13,
      28,
    ),
    titleWeight,
    subtitleWeight,
    titleColor: isHex(src.titleColor) ? src.titleColor : DEFAULT_TEXT_SETTINGS.titleColor,
    subtitleColor: isHex(src.subtitleColor)
      ? src.subtitleColor
      : DEFAULT_TEXT_SETTINGS.subtitleColor,
    textAlign,
    lineHeight: Number(
      clamp(Number(src.lineHeight ?? DEFAULT_TEXT_SETTINGS.lineHeight), 1.15, 1.9).toFixed(2),
    ),
    titleSubtitleGap: clamp(
      Number(src.titleSubtitleGap ?? DEFAULT_TEXT_SETTINGS.titleSubtitleGap),
      2,
      24,
    ),
    verticalOffset: clamp(
      Number(src.verticalOffset ?? DEFAULT_TEXT_SETTINGS.verticalOffset),
      -28,
      28,
    ),
    textShadow,
    showSubtitle:
      typeof src.showSubtitle === 'boolean'
        ? src.showSubtitle
        : DEFAULT_TEXT_SETTINGS.showSubtitle,
  };
}

export function getPosterFontCss(fontId: PosterFontId): string {
  return (
    POSTER_FONT_OPTIONS.find((f) => f.id === fontId)?.cssFamily ??
    '"Vazirmatn", sans-serif'
  );
}

export function getTextShadowCss(shadow: PosterTextShadow): string {
  if (shadow === 'soft') return '0 2px 6px rgba(0, 0, 0, 0.45)';
  if (shadow === 'strong') return '0 3px 10px rgba(0, 0, 0, 0.85)';
  return 'none';
}

const RESOLUTION_LONG_EDGE: Record<ImageResolution, number> = {
  '1K': 1280,
  '2K': 2048,
  '4K': 3840,
};

const ASPECT_RATIO_FACTORS: Record<AspectRatioOption, [number, number]> = {
  '2:3': [1023, 1537],
  '3:4': [3, 4],
  '4:3': [4, 3],
  '1:1': [1, 1],
  '16:9': [16, 9],
  '9:16': [9, 16],
};

export function getExportDimensions(
  resolution: ImageResolution,
  aspectRatio: AspectRatioOption = '3:4',
): { width: number; height: number } {
  const longEdge = RESOLUTION_LONG_EDGE[resolution];
  const [rw, rh] = ASPECT_RATIO_FACTORS[aspectRatio];
  if (rw >= rh) {
    return {
      width: longEdge,
      height: Math.round((longEdge * rh) / rw),
    };
  }
  return {
    width: Math.round((longEdge * rw) / rh),
    height: longEdge,
  };
}

export function getCustomTemplateDimensions(
  resolution: ImageResolution,
  naturalWidth: number,
  naturalHeight: number,
): { width: number; height: number } {
  const longEdge = RESOLUTION_LONG_EDGE[resolution];
  const safeW = Math.max(1, naturalWidth);
  const safeH = Math.max(1, naturalHeight);
  if (safeW >= safeH) {
    return {
      width: longEdge,
      height: Math.round((longEdge * safeH) / safeW),
    };
  }
  return {
    width: Math.round((longEdge * safeW) / safeH),
    height: longEdge,
  };
}

export function clampBoxRect(
  input: Partial<TemplateBoxRect>,
  minPct = 8,
): TemplateBoxRect {
  const safeMin = clamp(minPct, 4, 50);
  const x = clamp(Number(input.x ?? 10), 0, 100 - safeMin);
  const y = clamp(Number(input.y ?? 10), 0, 100 - safeMin);
  const width = clamp(Number(input.width ?? 80), safeMin, 100 - x);
  const height = clamp(Number(input.height ?? 14), safeMin, 100 - y);
  const radius = clamp(Number(input.radius ?? 16), 0, 60);
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    width: Number(width.toFixed(1)),
    height: Number(height.toFixed(1)),
    radius: Math.round(radius),
  };
}

export function buildCustomTemplatePresetRects(
  preset: CustomTemplatePresetId,
): { textRect: TemplateBoxRect; photoRects: TemplateBoxRect[] } {
  if (preset === 'hero-top') {
    return {
      textRect: { x: 10, y: 8, width: 80, height: 15, radius: 16 },
      photoRects: [{ x: 10, y: 27, width: 80, height: 58, radius: 20 }],
    };
  }
  if (preset === 'two-frame') {
    return {
      textRect: { x: 12, y: 21, width: 76, height: 13, radius: 16 },
      photoRects: [
        { x: 12, y: 3, width: 76, height: 16, radius: 18 },
        { x: 10, y: 37, width: 80, height: 48, radius: 18 },
      ],
    };
  }
  return {
    textRect: { x: 20.5, y: 20.1, width: 59, height: 12, radius: 16 },
    photoRects: [
      { x: 19.1, y: 2.1, width: 61.8, height: 15.8, radius: 32 },
      { x: 9.8, y: 35.1, width: 80.4, height: 12.1, radius: 22 },
      { x: 9.8, y: 50.2, width: 80.4, height: 10.9, radius: 22 },
      { x: 9.8, y: 64.3, width: 80.4, height: 9.5, radius: 22 },
      { x: 9.8, y: 76.6, width: 80.4, height: 7.8, radius: 18 },
    ],
  };
}

export function formatTopicList(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.replace(/^[-•*\d.)\s]+/, '').trim())
    .filter((line) => line.length > 0)
    .slice(0, 6);
}

export interface GenerateImageValidationInput {
  prompt?: unknown;
  imageSize?: unknown;
  aspectRatio?: unknown;
  referenceImagePaths?: unknown;
}

export interface ValidatedGenerateImagePayload {
  prompt: string;
  imageSize: ImageResolution;
  aspectRatio: AspectRatioOption;
  referenceImagePaths: string[];
}

const VALID_SIZES: ImageResolution[] = ['1K', '2K', '4K'];
const VALID_RATIOS: AspectRatioOption[] = ['2:3', '3:4', '4:3', '1:1', '16:9', '9:16'];
const ALLOWED_PHOTO_SRCS = new Set(UPLOADED_LAB_PHOTOS.map((p) => p.src));

export function validateGenerateImageRequest(
  input: GenerateImageValidationInput,
): { ok: true; value: ValidatedGenerateImagePayload } | { ok: false; error: string } {
  if (typeof input.prompt !== 'string' || input.prompt.trim().length < 5) {
    return {
      ok: false,
      error: 'لطفاً یک توضیح معتبر (حداقل ۵ کاراکتر) برای ساخت تصویر وارد کنید.',
    };
  }

  const imageSize =
    typeof input.imageSize === 'string' && VALID_SIZES.includes(input.imageSize as ImageResolution)
      ? (input.imageSize as ImageResolution)
      : '1K';

  if (input.imageSize !== undefined && !VALID_SIZES.includes(input.imageSize as ImageResolution)) {
    return {
      ok: false,
      error: 'ابعاد تصویر نامعتبر است. یکی از گزینه‌های 1K، 2K یا 4K را انتخاب کنید.',
    };
  }

  const aspectRatio =
    typeof input.aspectRatio === 'string' &&
    VALID_RATIOS.includes(input.aspectRatio as AspectRatioOption)
      ? (input.aspectRatio as AspectRatioOption)
      : '3:4';

  if (
    input.aspectRatio !== undefined &&
    !VALID_RATIOS.includes(input.aspectRatio as AspectRatioOption)
  ) {
    return {
      ok: false,
      error: 'نسبت تصویر نامعتبر است.',
    };
  }

  const rawRefs = Array.isArray(input.referenceImagePaths) ? input.referenceImagePaths : [];
  const safeRefs: string[] = [];
  for (const item of rawRefs) {
    if (typeof item === 'string' && ALLOWED_PHOTO_SRCS.has(item)) {
      safeRefs.push(item);
    }
  }

  return {
    ok: true,
    value: {
      prompt: input.prompt.trim(),
      imageSize,
      aspectRatio,
      referenceImagePaths: safeRefs.slice(0, 3),
    },
  };
}

export function buildPosterAiPrompt(data: PosterData, styleHint: string): string {
  return [
    `Editorial academic event poster artwork for "${data.title}".`,
    `Theme: University ICPC competitive programming debugging workshop, algorithmic problem-solving, graph theory nodes, clean geometric grid lines, team collaboration at a computer lab.`,
    `Visual style: ${styleHint}.`,
    `Color palette inspired by ICPC cobalt blue (#1D4ED8), crisp warm gold (#D97706), and clean off-white paper surfaces. High contrast, sharp editorial print composition, clean focal area with space for typography.`,
  ].join(' ');
}

export function clampUniversitySettings(
  input?: Partial<UniversityTemplateSettings>,
): UniversityTemplateSettings {
  const src = input ?? {};
  const isHex = (v: unknown): v is string =>
    typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

  return {
    universityTitle:
      typeof src.universityTitle === 'string'
        ? src.universityTitle
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.universityTitle,
    facultyTitle:
      typeof src.facultyTitle === 'string'
        ? src.facultyTitle
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.facultyTitle,
    universityLogoSrc:
      typeof src.universityLogoSrc === 'string' ? src.universityLogoSrc : '',
    universityLogoLabel:
      typeof src.universityLogoLabel === 'string'
        ? src.universityLogoLabel
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.universityLogoLabel,
    showUniversityLogoBox:
      typeof src.showUniversityLogoBox === 'boolean'
        ? src.showUniversityLogoBox
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.showUniversityLogoBox,
    showIcpcHeaderLogo:
      typeof src.showIcpcHeaderLogo === 'boolean'
        ? src.showIcpcHeaderLogo
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.showIcpcHeaderLogo,
    plaqueTitle:
      typeof src.plaqueTitle === 'string'
        ? src.plaqueTitle
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.plaqueTitle,
    eventHighlight:
      typeof src.eventHighlight === 'string'
        ? src.eventHighlight
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.eventHighlight,
    showHighlightLines:
      typeof src.showHighlightLines === 'boolean'
        ? src.showHighlightLines
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.showHighlightLines,
    instructorText:
      typeof src.instructorText === 'string'
        ? src.instructorText
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.instructorText,
    showInstructorBadge:
      typeof src.showInstructorBadge === 'boolean'
        ? src.showInstructorBadge
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.showInstructorBadge,
    showCenterIcon:
      typeof src.showCenterIcon === 'boolean'
        ? src.showCenterIcon
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.showCenterIcon,
    footerHeadline:
      typeof src.footerHeadline === 'string'
        ? src.footerHeadline
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.footerHeadline,
    footerHighlight:
      typeof src.footerHighlight === 'string'
        ? src.footerHighlight
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.footerHighlight,
    footerSubtitle:
      typeof src.footerSubtitle === 'string'
        ? src.footerSubtitle
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.footerSubtitle,
    showFooterIcons:
      typeof src.showFooterIcons === 'boolean'
        ? src.showFooterIcons
        : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.showFooterIcons,
    navyColor: isHex(src.navyColor)
      ? src.navyColor
      : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.navyColor,
    goldColor: isHex(src.goldColor)
      ? src.goldColor
      : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.goldColor,
    dividerColor: isHex(src.dividerColor)
      ? src.dividerColor
      : DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.dividerColor,
    dividerWidth: Math.round(
      clamp(
        Number(src.dividerWidth ?? DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.dividerWidth),
        0,
        24,
      ),
    ),
  };
}

export function clampClassicTripleSettings(
  input?: Partial<ClassicTripleTemplateSettings>,
): ClassicTripleTemplateSettings {
  const src = input ?? {};
  const isHex = (v: unknown): v is string =>
    typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
  const headerMode: ClassicTripleHeaderMode =
    src.headerMode === 'text' ||
    src.headerMode === 'logo' ||
    src.headerMode === 'photo' ||
    src.headerMode === 'empty'
      ? src.headerMode
      : DEFAULT_CLASSIC_TRIPLE_SETTINGS.headerMode;

  return {
    headerMode,
    headerBadgeText:
      typeof src.headerBadgeText === 'string'
        ? src.headerBadgeText
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.headerBadgeText,
    headerTitle:
      typeof src.headerTitle === 'string'
        ? src.headerTitle
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.headerTitle,
    headerSubtitle:
      typeof src.headerSubtitle === 'string'
        ? src.headerSubtitle
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.headerSubtitle,
    headerLogoSrc: typeof src.headerLogoSrc === 'string' ? src.headerLogoSrc : '',
    headerTextColor: isHex(src.headerTextColor)
      ? src.headerTextColor
      : DEFAULT_CLASSIC_TRIPLE_SETTINGS.headerTextColor,
    bannerTitle:
      typeof src.bannerTitle === 'string'
        ? src.bannerTitle
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.bannerTitle,
    bannerSubtitle:
      typeof src.bannerSubtitle === 'string'
        ? src.bannerSubtitle
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.bannerSubtitle,
    showBannerSubtitle:
      typeof src.showBannerSubtitle === 'boolean'
        ? src.showBannerSubtitle
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.showBannerSubtitle,
    showGoldSideLines:
      typeof src.showGoldSideLines === 'boolean'
        ? src.showGoldSideLines
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.showGoldSideLines,
    footerText:
      typeof src.footerText === 'string'
        ? src.footerText
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.footerText,
    showFooterText:
      typeof src.showFooterText === 'boolean'
        ? src.showFooterText
        : DEFAULT_CLASSIC_TRIPLE_SETTINGS.showFooterText,
    footerTextColor: isHex(src.footerTextColor)
      ? src.footerTextColor
      : DEFAULT_CLASSIC_TRIPLE_SETTINGS.footerTextColor,
  };
}

export function clampOverlay(
  input: Partial<PosterOverlay> & Pick<PosterOverlay, 'id' | 'type'>,
): PosterOverlay {
  const width = clamp(Number(input.width ?? (input.type === 'text' ? 38 : 20)), 8, 92);
  const x = clamp(Number(input.x ?? 8), 0, Math.max(0, 100 - width));
  const y = clamp(Number(input.y ?? 84), 0, 94);
  const opacity = Math.round(clamp(Number(input.opacity ?? 100), 15, 100));
  const rotation = Math.round(clamp(Number(input.rotation ?? 0), -45, 45));
  const validColor = (val: unknown, fallback: string) =>
    typeof val === 'string' && (/^#[0-9a-fA-F]{6}$/.test(val) || val === 'transparent')
      ? val
      : fallback;

  const fontFamily: PosterFontId =
    input.fontFamily && VALID_FONTS.has(input.fontFamily) ? input.fontFamily : 'vazirmatn';

  return {
    id: input.id,
    type: input.type,
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    width: Number(width.toFixed(1)),
    opacity,
    rotation,
    text: typeof input.text === 'string' ? input.text : 'ثبت‌نام رایگان در کانال',
    fontFamily,
    fontSize: clamp(Number(input.fontSize ?? 22), 12, 48),
    color: validColor(input.color, '#FFFFFF'),
    bgColor: validColor(input.bgColor, '#0F172A'),
    borderColor: validColor(input.borderColor, '#FBBF24'),
    radius: Math.round(clamp(Number(input.radius ?? 14), 0, 40)),
    qrValue: typeof input.qrValue === 'string' ? input.qrValue : 'https://icpc.global',
    qrColor: validColor(input.qrColor, '#0F172A'),
    qrBgColor: validColor(input.qrBgColor, '#FFFFFF'),
    qrLabel: typeof input.qrLabel === 'string' ? input.qrLabel : 'اسکن برای ثبت‌نام',
    imageSrc: typeof input.imageSrc === 'string' ? input.imageSrc : '',
    label: typeof input.label === 'string' ? input.label : 'لوگوی انجمن',
    sourceTemplateId: typeof input.sourceTemplateId === 'string' ? input.sourceTemplateId : undefined,
    fontWeight: ([400, 500, 700, 900].includes(Number(input.fontWeight))
      ? Number(input.fontWeight)
      : 700) as 400 | 500 | 700 | 900,
    textAlign: input.textAlign === 'left' || input.textAlign === 'right' ? input.textAlign : 'center',
    lineHeight: clamp(Number(input.lineHeight ?? 1.35), 1, 2.2),
    padding: clamp(Number(input.padding ?? 10), 0, 30),
    shadow: input.shadow !== false,
  };
}

export function swapPhotoSlots(
  slots: PosterPhotoSlot[],
  indexA: number,
  indexB: number,
): PosterPhotoSlot[] {
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= slots.length ||
    indexB >= slots.length
  ) {
    return slots;
  }
  const slotA = slots[indexA];
  const slotB = slots[indexB];
  return slots.map((slot, idx) => {
    if (idx === indexA) {
      return {
        ...slot,
        src: slotB.src,
        originalSrc: slotB.originalSrc,
        adjustments: { ...slotB.adjustments },
      };
    }
    if (idx === indexB) {
      return {
        ...slot,
        src: slotA.src,
        originalSrc: slotA.originalSrc,
        adjustments: { ...slotA.adjustments },
      };
    }
    return slot;
  });
}

export function applyAdjustmentsToAllSlots(
  slots: PosterPhotoSlot[],
  sourceIndex: number,
): PosterPhotoSlot[] {
  const source = slots[sourceIndex];
  if (!source) return slots;
  const { brightness, contrast, saturate } = source.adjustments;
  return slots.map((slot, idx) =>
    idx === sourceIndex
      ? slot
      : {
          ...slot,
          adjustments: clampPhotoAdjustments({
            ...slot.adjustments,
            brightness,
            contrast,
            saturate,
          }),
        },
  );
}

export function getExportMimeAndExtension(format: ExportFormat): {
  mimeType: string;
  extension: string;
} {
  if (format === 'jpeg') return { mimeType: 'image/jpeg', extension: 'jpg' };
  if (format === 'webp') return { mimeType: 'image/webp', extension: 'webp' };
  return { mimeType: 'image/png', extension: 'png' };
}

export interface StudioProjectSnapshot {
  version: 1;
  posterData: PosterData;
  labPhotos: LabPhoto[];
  customTemplates: CustomPosterTemplate[];
}

export function serializeStudioProject(snapshot: Omit<StudioProjectSnapshot, 'version'>): string {
  const payload: StudioProjectSnapshot = {
    version: 1,
    posterData: snapshot.posterData,
    labPhotos: snapshot.labPhotos,
    customTemplates: snapshot.customTemplates,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseStudioProject(
  rawJson: string,
): { ok: true; value: StudioProjectSnapshot } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<StudioProjectSnapshot>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.posterData ||
      typeof parsed.posterData !== 'object' ||
      !Array.isArray(parsed.posterData.photoSlots)
    ) {
      return { ok: false, error: 'فایل پروژه معتبر نیست یا ساختار درستی ندارد.' };
    }

    const safeTextSettings = clampTextSettings(parsed.posterData.textSettings);
    const safeSlots = DEFAULT_PHOTO_SLOTS.map((def, idx) => {
      const incoming = parsed.posterData?.photoSlots?.[idx];
      if (!incoming) return { ...def, adjustments: { ...def.adjustments } };
      return {
        ...def,
        ...incoming,
        id: def.id,
        label: def.label,
        adjustments: clampPhotoAdjustments(incoming.adjustments ?? {}),
      };
    });

    const safeOverlays = Array.isArray(parsed.posterData.overlays)
      ? parsed.posterData.overlays
          .filter(
            (o): o is PosterOverlay =>
              Boolean(o && typeof o.id === 'string' && (o.type === 'text' || o.type === 'qr' || o.type === 'logo')),
          )
          .map((o) => clampOverlay(o))
      : [];

    const safeUniversityTemplate = clampUniversitySettings(parsed.posterData.universityTemplate);
    const safeClassicTriple = clampClassicTripleSettings(parsed.posterData.classicTripleTemplate);

    const safePosterData: PosterData = {
      ...DEFAULT_POSTER_DATA,
      ...parsed.posterData,
      photoSlots: safeSlots,
      textSettings: safeTextSettings,
      overlays: safeOverlays,
      universityTemplate: safeUniversityTemplate,
      classicTripleTemplate: safeClassicTriple,
    };

    const safePhotos = Array.isArray(parsed.labPhotos)
      ? parsed.labPhotos.filter((p): p is LabPhoto => Boolean(p && typeof p.id === 'string' && typeof p.src === 'string'))
      : UPLOADED_LAB_PHOTOS.map((p) => ({ ...p, originalSrc: p.src }));

    const safeTemplates = Array.isArray(parsed.customTemplates)
      ? parsed.customTemplates.filter(
          (t): t is CustomPosterTemplate =>
            Boolean(t && typeof t.id === 'string' && typeof t.backgroundSrc === 'string'),
        )
      : [];

    return {
      ok: true,
      value: {
        version: 1,
        posterData: safePosterData,
        labPhotos: safePhotos,
        customTemplates: safeTemplates,
      },
    };
  } catch {
    return { ok: false, error: 'خواندن فایل پروژه با خطا مواجه شد.' };
  }
}
