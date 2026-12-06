import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAdjustmentsToAllSlots,
  buildCssFilter,
  buildCssTransform,
  buildCustomTemplatePresetRects,
  buildPosterAiPrompt,
  clampBoxRect,
  clampClassicTripleSettings,
  clampOverlay,
  clampPhotoAdjustments,
  clampTextSettings,
  clampUniversitySettings,
  CLASSIC_TRIPLE_HEADER_RECT,
  CLASSIC_TRIPLE_PHOTO_RECTS,
  DEFAULT_CLASSIC_TRIPLE_SETTINGS,
  DEFAULT_PHOTO_SLOTS,
  DEFAULT_POSTER_DATA,
  DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS,
  formatTopicList,
  getCustomTemplateDimensions,
  getExportDimensions,
  getExportMimeAndExtension,
  getPosterFontCss,
  getTextShadowCss,
  parseStudioProject,
  serializeStudioProject,
  swapPhotoSlots,
  UNIVERSITY_COLLAGE_RECTS,
  UPLOADED_LAB_PHOTOS,
  validateGenerateImageRequest,
} from './posterConfig';
import {
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from './posterHistory';
import {
  buildSourceCssFilter,
  clampCropRect,
  computeAspectCropRect,
  DEFAULT_SOURCE_EDIT_STATE,
  getTransformedImageDimensions,
} from './photoEditor';

test('getExportDimensions returns expected 1K, 2K, and 4K poster pixel dimensions', () => {
  assert.deepEqual(getExportDimensions('1K', '3:4'), { width: 960, height: 1280 });
  assert.deepEqual(getExportDimensions('2K', '3:4'), { width: 1536, height: 2048 });
  assert.deepEqual(getExportDimensions('4K', '3:4'), { width: 2880, height: 3840 });
  assert.deepEqual(getExportDimensions('2K', '2:3'), { width: 1363, height: 2048 });
  assert.deepEqual(getExportDimensions('4K', '16:9'), { width: 3840, height: 2160 });
  assert.deepEqual(getExportDimensions('2K', '1:1'), { width: 2048, height: 2048 });
});

test('formatTopicList strips bullets, trims whitespace, and limits count', () => {
  const input = '  - گراف و درخت\n• برنامه‌نویسی پویا\n1. تحلیل پیچیدگی\n\n  تست مرزی  ';
  assert.deepEqual(formatTopicList(input), [
    'گراف و درخت',
    'برنامه‌نویسی پویا',
    'تحلیل پیچیدگی',
    'تست مرزی',
  ]);
});

test('validateGenerateImageRequest validates prompt, sizes (1K/2K/4K), and sanitizes reference paths', () => {
  const invalidPrompt = validateGenerateImageRequest({ prompt: 'abc', imageSize: '2K' });
  assert.equal(invalidPrompt.ok, false);

  const invalidSize = validateGenerateImageRequest({
    prompt: 'ICPC algorithmic programming poster',
    imageSize: '8K',
  });
  assert.equal(invalidSize.ok, false);

  const valid = validateGenerateImageRequest({
    prompt: 'ICPC algorithmic programming poster',
    imageSize: '4K',
    aspectRatio: '3:4',
    referenceImagePaths: [
      UPLOADED_LAB_PHOTOS[0].src,
      '/etc/passwd',
      '../secret.jpg',
      UPLOADED_LAB_PHOTOS[2].src,
    ],
  });

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.imageSize, '4K');
    assert.equal(valid.value.aspectRatio, '3:4');
    assert.deepEqual(valid.value.referenceImagePaths, [
      UPLOADED_LAB_PHOTOS[0].src,
      UPLOADED_LAB_PHOTOS[2].src,
    ]);
  }
});

test('buildPosterAiPrompt includes poster title and style hint', () => {
  const prompt = buildPosterAiPrompt(DEFAULT_POSTER_DATA, 'minimalist Swiss editorial');
  assert.ok(prompt.includes(DEFAULT_POSTER_DATA.title));
  assert.ok(prompt.includes('minimalist Swiss editorial'));
  assert.ok(prompt.includes('ICPC'));
});

test('clampPhotoAdjustments clamps zoom (shrink & enlarge), pan, filters, and normalizes rotation', () => {
  const shrunk = clampPhotoAdjustments({ zoom: 0.1 });
  assert.equal(shrunk.zoom, 0.4);

  const shrunkMid = clampPhotoAdjustments({ zoom: 0.7 });
  assert.equal(shrunkMid.zoom, 0.7);

  const clamped = clampPhotoAdjustments({
    zoom: 5,
    panX: -120,
    panY: 85,
    brightness: 10,
    contrast: 220,
    saturate: -20,
    rotation: 450,
  });

  assert.deepEqual(clamped, {
    zoom: 2.5,
    panX: -50,
    panY: 50,
    brightness: 50,
    contrast: 160,
    saturate: 0,
    rotation: 90,
  });

  assert.equal(
    buildCssFilter(clamped),
    'brightness(50%) contrast(160%) saturate(0%)',
  );
  assert.equal(
    buildCssTransform(clamped),
    'translate(-50%, 50%) scale(2.5) rotate(90deg)',
  );
  assert.equal(DEFAULT_PHOTO_SLOTS.length, 5);
});

test('photoEditor crop, aspect ratio, filter, and rotated dimensions work accurately', () => {
  const clampedCrop = clampCropRect({ x: -0.2, y: 0.9, width: 0.05, height: 0.5 });
  assert.equal(clampedCrop.x, 0);
  assert.equal(clampedCrop.y, 0.85);
  assert.equal(clampedCrop.width, 0.15);
  assert.equal(clampedCrop.height, 0.15);

  const squareCrop = computeAspectCropRect(1, 1.5);
  assert.equal(squareCrop.height, 1);
  assert.ok(Math.abs(squareCrop.width - 0.6667) < 0.001);

  const rotated90 = getTransformedImageDimensions(1200, 800, 90);
  assert.deepEqual(rotated90, { width: 800, height: 1200 });

  const warmFilter = buildSourceCssFilter({
    ...DEFAULT_SOURCE_EDIT_STATE,
    brightness: 110,
    warmth: 20,
  });
  assert.equal(warmFilter, 'brightness(110%) contrast(100%) saturate(100%) sepia(15%)');
});

test('clampTextSettings validates font family, sizes, weights, colors, alignment, and shadow', () => {
  const clamped = clampTextSettings({
    titleFontFamily: 'lalezar',
    subtitleFontFamily: 'ibm-plex',
    titleFontSize: 80,
    subtitleFontSize: 8,
    titleWeight: 700,
    subtitleWeight: 400,
    titleColor: 'not-a-hex',
    subtitleColor: '#93C5FD',
    textAlign: 'right',
    lineHeight: 3,
    titleSubtitleGap: 100,
    verticalOffset: -90,
    textShadow: 'strong',
    showSubtitle: true,
  });

  assert.equal(clamped.titleFontFamily, 'lalezar');
  assert.equal(clamped.subtitleFontFamily, 'ibm-plex');
  assert.equal(clamped.titleFontSize, 54);
  assert.equal(clamped.subtitleFontSize, 13);
  assert.equal(clamped.titleWeight, 700);
  assert.equal(clamped.subtitleWeight, 400);
  assert.equal(clamped.titleColor, '#FFFFFF');
  assert.equal(clamped.subtitleColor, '#93C5FD');
  assert.equal(clamped.textAlign, 'right');
  assert.equal(clamped.lineHeight, 1.9);
  assert.equal(clamped.titleSubtitleGap, 24);
  assert.equal(clamped.verticalOffset, -28);
  assert.equal(clamped.textShadow, 'strong');
  assert.ok(getPosterFontCss('lalezar').includes('Lalezar'));
  assert.ok(getTextShadowCss('strong').includes('0.85'));
});

test('custom template helpers clamp box rects, build presets, and preserve aspect dimensions', () => {
  const clampedRect = clampBoxRect({ x: -10, y: 95, width: 200, height: 2, radius: 99 });
  assert.equal(clampedRect.x, 0);
  assert.equal(clampedRect.y, 92);
  assert.equal(clampedRect.width, 100);
  assert.equal(clampedRect.height, 8);
  assert.equal(clampedRect.radius, 60);

  const heroPreset = buildCustomTemplatePresetRects('hero-top');
  assert.equal(heroPreset.photoRects.length, 1);

  const fivePreset = buildCustomTemplatePresetRects('five-frame');
  assert.equal(fivePreset.photoRects.length, 5);

  const portraitDims = getCustomTemplateDimensions('2K', 1000, 2000);
  assert.deepEqual(portraitDims, { width: 1024, height: 2048 });

  const landscapeDims = getCustomTemplateDimensions('1K', 1600, 900);
  assert.deepEqual(landscapeDims, { width: 1280, height: 720 });
});

test('overlay clamping, slot swapping, batch sync, history stack, and project JSON work accurately', () => {
  const ov = clampOverlay({
    id: 'ov-1',
    type: 'qr',
    x: 90,
    y: 120,
    width: 30,
    opacity: 5,
    rotation: 90,
    qrValue: 'https://icpc.global',
  });
  assert.equal(ov.width, 30);
  assert.equal(ov.x, 70);
  assert.equal(ov.y, 94);
  assert.equal(ov.opacity, 15);
  assert.equal(ov.rotation, 45);

  const swapped = swapPhotoSlots(DEFAULT_PHOTO_SLOTS, 0, 2);
  assert.equal(swapped[0].src, DEFAULT_PHOTO_SLOTS[2].src);
  assert.equal(swapped[2].src, DEFAULT_PHOTO_SLOTS[0].src);

  const modified = swapped.map((s, idx) =>
    idx === 0 ? { ...s, adjustments: { ...s.adjustments, brightness: 130, contrast: 120 } } : s,
  );
  const synced = applyAdjustmentsToAllSlots(modified, 0);
  assert.equal(synced[3].adjustments.brightness, 130);
  assert.equal(synced[3].adjustments.contrast, 120);

  let hist = createHistory({ count: 1 });
  hist = pushHistory(hist, { count: 2 });
  hist = pushHistory(hist, { count: 3 });
  assert.equal(hist.present.count, 3);
  hist = undoHistory(hist);
  assert.equal(hist.present.count, 2);
  hist = redoHistory(hist);
  assert.equal(hist.present.count, 3);

  assert.deepEqual(getExportMimeAndExtension('jpeg'), {
    mimeType: 'image/jpeg',
    extension: 'jpg',
  });

  const json = serializeStudioProject({
    posterData: { ...DEFAULT_POSTER_DATA, overlays: [ov] },
    labPhotos: UPLOADED_LAB_PHOTOS,
    customTemplates: [],
  });
  const parsed = parseStudioProject(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.value.posterData.overlays?.length, 1);
    assert.equal(parsed.value.posterData.overlays?.[0].qrValue, 'https://icpc.global');
  }
});

test('clampUniversitySettings validates colors, dividers, and persists in studio project JSON', () => {
  assert.equal(UNIVERSITY_COLLAGE_RECTS.length, 5);
  const clamped = clampUniversitySettings({
    universityTitle: 'دانشگاه صنعتی امیرکبیر',
    navyColor: 'invalid',
    goldColor: '#FBBF24',
    dividerWidth: 80,
    showInstructorBadge: false,
  });

  assert.equal(clamped.universityTitle, 'دانشگاه صنعتی امیرکبیر');
  assert.equal(clamped.navyColor, DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.navyColor);
  assert.equal(clamped.goldColor, '#FBBF24');
  assert.equal(clamped.dividerWidth, 24);
  assert.equal(clamped.showInstructorBadge, false);

  const json = serializeStudioProject({
    posterData: {
      ...DEFAULT_POSTER_DATA,
      template: 'university-icpc',
      universityTemplate: clamped,
    },
    labPhotos: UPLOADED_LAB_PHOTOS,
    customTemplates: [],
  });
  const parsed = parseStudioProject(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.value.posterData.universityTemplate?.universityTitle, 'دانشگاه صنعتی امیرکبیر');
    assert.equal(parsed.value.posterData.universityTemplate?.dividerWidth, 24);
    assert.equal(parsed.value.posterData.universityTemplate?.showInstructorBadge, false);
  }
});

test('clampClassicTripleSettings validates header modes, colors, rects, and persists in studio project JSON', () => {
  assert.equal(CLASSIC_TRIPLE_PHOTO_RECTS.length, 3);
  assert.ok(CLASSIC_TRIPLE_HEADER_RECT.width > 50);

  const clamped = clampClassicTripleSettings({
    headerMode: 'photo',
    headerTitle: 'همایش برنامه‌نویسی',
    headerTextColor: 'bad-hex',
    bannerTitle: 'مسابقه الگوریتم پاییز',
    showBannerSubtitle: false,
    showGoldSideLines: false,
    footerText: 'دانشکده کامپیوتر · اتاق ۲۰۲',
    footerTextColor: '#FDE68A',
    showFooterText: true,
  });

  assert.equal(clamped.headerMode, 'photo');
  assert.equal(clamped.headerTitle, 'همایش برنامه‌نویسی');
  assert.equal(clamped.headerTextColor, DEFAULT_CLASSIC_TRIPLE_SETTINGS.headerTextColor);
  assert.equal(clamped.bannerTitle, 'مسابقه الگوریتم پاییز');
  assert.equal(clamped.showBannerSubtitle, false);
  assert.equal(clamped.showGoldSideLines, false);
  assert.equal(clamped.footerTextColor, '#FDE68A');

  const fallbackMode = clampClassicTripleSettings({
    headerMode: 'invalid' as unknown as 'text',
  });
  assert.equal(fallbackMode.headerMode, DEFAULT_CLASSIC_TRIPLE_SETTINGS.headerMode);

  const json = serializeStudioProject({
    posterData: {
      ...DEFAULT_POSTER_DATA,
      template: 'classic-triple-frames',
      classicTripleTemplate: clamped,
    },
    labPhotos: UPLOADED_LAB_PHOTOS,
    customTemplates: [],
  });
  const parsed = parseStudioProject(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.value.posterData.template, 'classic-triple-frames');
    assert.equal(parsed.value.posterData.classicTripleTemplate?.headerMode, 'photo');
    assert.equal(parsed.value.posterData.classicTripleTemplate?.bannerTitle, 'مسابقه الگوریتم پاییز');
    assert.equal(parsed.value.posterData.classicTripleTemplate?.showGoldSideLines, false);
    assert.equal(parsed.value.posterData.classicTripleTemplate?.footerTextColor, '#FDE68A');
  }
});

test('clampOverlay preserves independent section typography and template ownership', () => {
  const overlay = clampOverlay({
    id: 'template-date',
    type: 'text',
    sourceTemplateId: 'custom-event-template',
    label: 'تاریخ و ساعت',
    text: 'پنجشنبه، ساعت ۱۰',
    x: 12,
    y: 82,
    width: 72,
    fontSize: 19,
    fontWeight: 500,
    textAlign: 'right',
    lineHeight: 1.6,
    padding: 6,
    shadow: false,
    color: '#FDE68A',
    bgColor: 'transparent',
  });

  assert.equal(overlay.sourceTemplateId, 'custom-event-template');
  assert.equal(overlay.label, 'تاریخ و ساعت');
  assert.equal(overlay.fontWeight, 500);
  assert.equal(overlay.textAlign, 'right');
  assert.equal(overlay.lineHeight, 1.6);
  assert.equal(overlay.padding, 6);
  assert.equal(overlay.shadow, false);
});

test('studio project JSON persists AI-detected custom template zones and style profile', () => {
  const template = {
    id: 'custom-smart-template',
    name: 'قالب هوشمند رویداد',
    backgroundSrc: 'data:image/png;base64,AA==',
    naturalWidth: 1080,
    naturalHeight: 1350,
    textRect: { x: 10, y: 8, width: 80, height: 18, radius: 12 },
    photoRects: [{ x: 8, y: 32, width: 84, height: 30, radius: 10 }],
    showTextBox: true,
    additionalTextRegions: [{
      id: 'date-zone', label: 'تاریخ و مکان', text: 'تاریخ برگزاری',
      x: 10, y: 84, width: 80, height: 6, radius: 8,
      fontSize: 18, color: '#FFFFFF', bgColor: 'transparent', textAlign: 'center' as const,
    }],
    styleProfile: { titleFontFamily: 'lalezar' as const, titleColor: '#FDE68A', titleFontSize: 42 },
    analysisSummary: 'پوستر رسمی با ناحیه عنوان و یک کادر عکس',
    analysisConfidence: 0.92,
  };
  const raw = serializeStudioProject({
    posterData: { ...DEFAULT_POSTER_DATA },
    labPhotos: [],
    customTemplates: [template],
  });
  const parsed = parseStudioProject(raw);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.customTemplates[0].additionalTextRegions?.[0].label, 'تاریخ و مکان');
  assert.equal(parsed.value.customTemplates[0].styleProfile?.titleFontFamily, 'lalezar');
  assert.equal(parsed.value.customTemplates[0].analysisConfidence, 0.92);
});

import {
  buildCustomTemplateFromAnalysis,
  buildPosterLayoutAlternatives,
  createPosterBackgroundSvg,
  type PosterReferenceAnalysis,
} from './designEngine';

test('poster design engine creates four bounded layout alternatives', () => {
  const analysis: PosterReferenceAnalysis = {
    summary: 'پوستر نمونه با تیتر برجسته و تصاویر چندگانه',
    confidence: 0.91,
    backgroundColor: '#0B1530',
    primaryColor: '#183B72',
    secondaryColor: '#E8EDF5',
    accentColor: '#F4B82A',
    mood: 'مدرن دانشگاهی',
    titleRect: { x: 8, y: 5, width: 84, height: 18, radius: 12 },
    photoRects: [
      { x: 8, y: 28, width: 40, height: 22, radius: 10 },
      { x: 52, y: 28, width: 40, height: 22, radius: 10 },
      { x: 8, y: 54, width: 40, height: 22, radius: 10 },
    ],
    additionalTextRegions: [{
      id: 'date', label: 'تاریخ و مکان', text: 'اطلاعات رویداد',
      x: 8, y: 84, width: 84, height: 6, radius: 8,
      fontSize: 18, color: '#FFFFFF', bgColor: 'transparent', textAlign: 'center',
    }],
    styleProfile: { titleFontFamily: 'lalezar', titleFontSize: 44, titleColor: '#FFFFFF' },
    warnings: [],
  };
  const alternatives = buildPosterLayoutAlternatives(analysis);
  assert.equal(alternatives.length, 4);
  assert.deepEqual(alternatives.map((item) => item.id), ['faithful', 'hero', 'grid', 'editorial']);
  for (const layout of alternatives) {
    for (const rect of [layout.titleRect, ...layout.photoRects, ...layout.additionalTextRegions]) {
      assert.ok(rect.x >= 0 && rect.y >= 0);
      assert.ok(rect.x + rect.width <= 100.001);
      assert.ok(rect.y + rect.height <= 100.001);
    }
    assert.ok(layout.photoRects.length <= 5);
  }
});

test('poster design engine creates an editable themed SVG template instead of flattening the reference', () => {
  const analysis: PosterReferenceAnalysis = {
    summary: 'پوستر نمونه', confidence: 0.85,
    backgroundColor: '#101827', primaryColor: '#1D4ED8', secondaryColor: '#F8FAFC', accentColor: '#FBBF24',
    mood: 'مدرن', titleRect: { x: 10, y: 8, width: 80, height: 18, radius: 8 },
    photoRects: [{ x: 10, y: 32, width: 80, height: 38, radius: 12 }],
    additionalTextRegions: [], styleProfile: {}, warnings: [],
  };
  const svg = createPosterBackgroundSvg(analysis, 1080, 1350);
  assert.ok(svg.startsWith('data:image/svg+xml;charset=utf-8,'));
  assert.ok(decodeURIComponent(svg).includes('#1D4ED8'));
  assert.ok(!decodeURIComponent(svg).includes('image/png'));
  const alternative = buildPosterLayoutAlternatives(analysis)[0];
  const template = buildCustomTemplateFromAnalysis('طرح جدید', analysis, alternative, 1080, 1350);
  assert.equal(template.naturalWidth, 1080);
  assert.equal(template.naturalHeight, 1350);
  assert.equal(template.photoRects.length, 1);
  assert.equal(template.name, 'طرح جدید');
  assert.ok(template.backgroundSrc.startsWith('data:image/svg+xml'));
});
