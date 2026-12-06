import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ACCENT_PALETTES,
  clampClassicTripleSettings,
  clampTextSettings,
  clampUniversitySettings,
  DEFAULT_CLASSIC_TRIPLE_SETTINGS,
  DEFAULT_TEXT_SETTINGS,
  DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS,
  POSTER_FONT_OPTIONS,
  type BlueSectionTextSettings,
  type ClassicTripleTemplateSettings,
  type CustomPosterTemplate,
  type ImageResolution,
  type LabPhoto,
  type PosterAccentId,
  type PosterData,
  type PosterOverlay,
  type PosterPhotoSlot,
  type PosterTemplateId,
  type PosterTextAlign,
  type PosterTextShadow,
  type UniversityTemplateSettings,
} from '../utils/posterConfig';
import { AiImageGeneratorPanel } from './AiImageGeneratorPanel';
import { ClassicTripleTemplateControls } from './ClassicTripleTemplateControls';
import { OverlaysControls } from './OverlaysControls';
import { PhotoEditorControls } from './PhotoEditorControls';
import { UniversityTemplateControls } from './UniversityTemplateControls';

const TEXT_COLOR_SWATCHES = [
  { color: '#FFFFFF', label: 'سفید خالص' },
  { color: '#FDE68A', label: 'طلایی روشن' },
  { color: '#FBBF24', label: 'طلایی المپیاد' },
  { color: '#93C5FD', label: 'آبی یخی' },
  { color: '#E2E8F0', label: 'نقره‌ای' },
  { color: '#34D399', label: 'سبز نعنایی' },
];

export type EditorTab = 'content' | 'design' | 'overlays' | 'ai';

interface PosterEditorPanelProps {
  data: PosterData;
  labPhotos: LabPhoto[];
  customTemplates: CustomPosterTemplate[];
  activeTab: EditorTab;
  onChangeTab: (tab: EditorTab) => void;
  onChangeData: (patch: Partial<PosterData>) => void;
  selectedSlotIndex: number;
  onSelectSlot: (index: number) => void;
  onUpdateSlot: (index: number, patch: Partial<PosterPhotoSlot>) => void;
  onSwapSlots: (indexA: number, indexB: number) => void;
  onApplyAdjustmentsToAll: (sourceIndex: number) => void;
  onClearSlotPhoto: (slotIndex: number) => void;
  onAddLibraryPhotos: (items: Array<{ dataUrl: string; title: string }>) => void;
  onReplaceLibraryPhoto: (photoId: string, dataUrl: string) => void;
  onDeleteLibraryPhoto: (photoId: string) => void;
  onClearAllPhotos: () => void;
  onRestoreDefaultPhotos: () => void;
  selectedOverlayId: string | null;
  onSelectOverlay: (id: string | null) => void;
  onAddOverlay: (overlay: PosterOverlay) => void;
  onUpdateOverlay: (id: string, patch: Partial<PosterOverlay>) => void;
  onRemoveOverlay: (id: string) => void;
  onMoveOverlayOrder: (id: string, direction: 'up' | 'down') => void;
  resolution: ImageResolution;
  onChangeResolution: (res: ImageResolution) => void;
  onInspectPhoto: (src: string) => void;
  onOpenSourceEditor: (slotIndex: number) => void;
  onRevertSlotSource: (slotIndex: number) => void;
  onOpenAddTemplate: () => void;
  onEditCustomTemplate: (template: CustomPosterTemplate) => void;
  onDeleteCustomTemplate: (templateId: string) => void;
}

const TEMPLATES: Array<{ id: PosterTemplateId; label: string; desc: string }> = [
  {
    id: 'classic-triple-frames',
    label: '۳ کادر طلایی و سرمه‌ای (جدید)',
    desc: 'کادر لوگو یا سربرگ بالا، نوار سرمه‌ای عنوان، ۳ کادر عکس بزرگ و متن پایانی',
  },
  {
    id: 'university-icpc',
    label: 'دانشگاهی ۵ عکس (ICPC)',
    desc: 'هدر و فوتر منحنی سرمه‌ای-طلایی، جای لوگو، پلاک شناور مدرس و ۵ کادر نامتقارن',
  },
  {
    id: 'corporate-blue-gold',
    label: 'آبی و طلایی (۵ کادر)',
    desc: 'متن در بخش آبی پررنگ و ۵ عکس قابل ویرایش در کادرهای سفید',
  },
  { id: 'editorial', label: 'آکادمیک روشن', desc: 'سفید، خوانا و مناسب چاپ دانشگاهی' },
  { id: 'contest-dark', label: 'تیره مسابقاتی', desc: 'پس‌زمینه سرمه‌ای تیره و شبکه‌بندی کد' },
  { id: 'swiss-grid', label: 'شبکه مهندسی', desc: 'کاغذ مهندسی با خطوط راهنمای دقیق' },
];

export function PosterEditorPanel({
  data,
  labPhotos,
  customTemplates,
  activeTab,
  onChangeTab,
  onChangeData,
  selectedSlotIndex,
  onSelectSlot,
  onUpdateSlot,
  onSwapSlots,
  onApplyAdjustmentsToAll,
  onClearSlotPhoto,
  onAddLibraryPhotos,
  onReplaceLibraryPhoto,
  onDeleteLibraryPhoto,
  onClearAllPhotos,
  onRestoreDefaultPhotos,
  selectedOverlayId,
  onSelectOverlay,
  onAddOverlay,
  onUpdateOverlay,
  onRemoveOverlay,
  onMoveOverlayOrder,
  resolution,
  onChangeResolution,
  onInspectPhoto,
  onOpenSourceEditor,
  onRevertSlotSource,
  onOpenAddTemplate,
  onEditCustomTemplate,
  onDeleteCustomTemplate,
}: PosterEditorPanelProps) {
  const activeCustomTemplate = customTemplates.find((t) => t.id === data.template);
  const isUniversityTemplate = data.template === 'university-icpc' && !activeCustomTemplate;
  const isClassicTripleTemplate =
    data.template === 'classic-triple-frames' && !activeCustomTemplate;
  const isFramedTemplate =
    data.template === 'corporate-blue-gold' ||
    isUniversityTemplate ||
    isClassicTripleTemplate ||
    Boolean(activeCustomTemplate);
  const ts = clampTextSettings(data.textSettings);
  const ut = clampUniversitySettings(data.universityTemplate);
  const ct = clampClassicTripleSettings(data.classicTripleTemplate);

  const updateTextSettings = (patch: Partial<BlueSectionTextSettings>) => {
    onChangeData({
      textSettings: clampTextSettings({ ...ts, ...patch }),
    });
  };

  const updateUniversitySettings = (patch: Partial<UniversityTemplateSettings>) => {
    onChangeData({
      universityTemplate: clampUniversitySettings({ ...ut, ...patch }),
    });
  };

  const updateClassicTripleSettings = (patch: Partial<ClassicTripleTemplateSettings>) => {
    onChangeData({
      classicTripleTemplate: clampClassicTripleSettings({ ...ct, ...patch }),
    });
  };

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: 'content', label: 'متن و فونت' },
    { id: 'design', label: 'عکس‌ها' },
    { id: 'overlays', label: 'لایه‌ها و QR' },
    { id: 'ai', label: 'تصویر AI' },
  ];

  return (
    <aside
      aria-label="پنل ویرایش پوستر"
      className="w-full shrink-0 overflow-hidden rounded-2xl border border-white/80 bg-white shadow-[0_14px_44px_rgba(15,23,42,.07)] lg:sticky lg:top-[104px] lg:max-h-[calc(100vh-124px)] lg:w-[400px] xl:w-[420px]"
    >
      {/* Segmented Inspector Tabs */}
      <div className="border-b border-slate-200/80 bg-slate-50/80 p-2.5">
        <div role="tablist" aria-label="بخش‌های ویرایشگر" className="grid grid-cols-4 gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`h-10 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'bg-white text-blue-700 shadow-sm border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="studio-scroll max-h-[calc(100vh-190px)] overflow-y-auto p-4 sm:p-5 lg:max-h-[calc(100vh-184px)]">
        {activeTab === 'content' && (
          <div className="space-y-4">
            {isClassicTripleTemplate ? (
              <ClassicTripleTemplateControls
                settings={ct}
                onChange={updateClassicTripleSettings}
                onReset={() =>
                  onChangeData({
                    classicTripleTemplate: { ...DEFAULT_CLASSIC_TRIPLE_SETTINGS },
                  })
                }
                onSelectHeaderPhotoSlot={() => {
                  onSelectSlot(3);
                  onChangeTab('design');
                }}
              />
            ) : isUniversityTemplate ? (
              <UniversityTemplateControls
                settings={ut}
                onChange={updateUniversitySettings}
                onReset={() =>
                  onChangeData({
                    universityTemplate: { ...DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS },
                  })
                }
              />
            ) : (
              <>
                {isFramedTemplate && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2.5 text-xs leading-relaxed text-blue-950">
                    {activeCustomTemplate ? (
                      <>
                        در قالب سفارشی <strong>{activeCustomTemplate.name}</strong>، متن در ناحیه مشخص‌شده و{' '}
                        <strong>{activeCustomTemplate.photoRects.length} کادر عکس</strong> روی تصویر قالب نمایش داده می‌شوند.
                      </>
                    ) : (
                      <>
                        در این قالب، تمام مطالب فقط درون <strong>بخش آبی پررنگ</strong> نمایش داده می‌شوند و هر ۵ کادر سفید دیگر مخصوص عکس‌های قابل ویرایش هستند.
                      </>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="poster-title" className="block text-xs font-semibold text-slate-700 mb-1">
                    عنوان اصلی پوستر
                  </label>
                  <input
                    id="poster-title"
                    type="text"
                    value={data.title}
                    onChange={(e) => onChangeData({ title: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="poster-subtitle" className="block text-xs font-semibold text-slate-700">
                      {isFramedTemplate ? 'متن و توضیحات ناحیه متن قالب' : 'زیرعنوان'}
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ts.showSubtitle}
                        onChange={(e) => updateTextSettings({ showSubtitle: e.target.checked })}
                        className="accent-blue-700"
                      />
                      <span>نمایش توضیحات</span>
                    </label>
                  </div>
                  {ts.showSubtitle && (
                    <textarea
                      id="poster-subtitle"
                      rows={3}
                      value={data.subtitle}
                      onChange={(e) => onChangeData({ subtitle: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 p-3 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  )}
                </div>
              </>
            )}

            {/* Comprehensive Font & Typography Controls */}
            <div className="border-t border-slate-200 pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900">تنظیمات فونت و ظاهر متن</h2>
                <button
                  type="button"
                  onClick={() => onChangeData({ textSettings: { ...DEFAULT_TEXT_SETTINGS } })}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>بازنشانی فونت</span>
                </button>
              </div>

              {/* Title Font Family Grid */}
              <div>
                <span className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                  فونت عنوان اصلی
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {POSTER_FONT_OPTIONS.map((font) => {
                    const active = ts.titleFontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateTextSettings({ titleFontFamily: font.id })}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-right transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-[11px] font-semibold truncate">{font.shortLabel}</span>
                        <span
                          className="text-xs font-bold shrink-0 mr-1.5"
                          style={{ fontFamily: font.cssFamily }}
                        >
                          تیتر
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title Size, Weight, Color */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <label htmlFor="title-font-size" className="font-semibold text-slate-700">
                    اندازه فونت عنوان
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="کوچک کردن فونت عنوان"
                      onClick={() => updateTextSettings({ titleFontSize: ts.titleFontSize - 2 })}
                      className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <span dir="ltr" className="min-w-[38px] text-center font-mono-code font-bold text-blue-700 tabular-nums">
                      {ts.titleFontSize}px
                    </span>
                    <button
                      type="button"
                      aria-label="بزرگ کردن فونت عنوان"
                      onClick={() => updateTextSettings({ titleFontSize: ts.titleFontSize + 2 })}
                      className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <input
                  id="title-font-size"
                  type="range"
                  min={24}
                  max={54}
                  step={1}
                  value={ts.titleFontSize}
                  onChange={(e) => updateTextSettings({ titleFontSize: Number(e.target.value) })}
                  className="w-full accent-blue-700 cursor-pointer"
                />

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-semibold text-slate-700">ضخامت عنوان</span>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { w: 500, label: 'معمولی' },
                      { w: 700, label: 'ضخیم' },
                      { w: 900, label: 'بسیار ضخیم' },
                    ] as const).map((item) => (
                      <button
                        key={item.w}
                        type="button"
                        aria-pressed={ts.titleWeight === item.w}
                        onClick={() => updateTextSettings({ titleWeight: item.w })}
                        className={`h-6 rounded border px-2 text-[10px] font-semibold whitespace-nowrap ${
                          ts.titleWeight === item.w
                            ? 'border-blue-600 bg-blue-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-semibold text-slate-700">رنگ عنوان</span>
                  <div className="flex items-center gap-1.5">
                    {TEXT_COLOR_SWATCHES.map((sw) => {
                      const active = ts.titleColor.toUpperCase() === sw.color;
                      return (
                        <button
                          key={sw.color}
                          type="button"
                          aria-label={`رنگ عنوان ${sw.label}`}
                          aria-pressed={active}
                          onClick={() => updateTextSettings({ titleColor: sw.color })}
                          className={`h-5 w-5 rounded border transition-transform ${
                            active
                              ? 'border-blue-600 ring-2 ring-blue-600/30 scale-110'
                              : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: sw.color }}
                        />
                      );
                    })}
                    <input
                      type="color"
                      aria-label="انتخاب رنگ دلخواه عنوان"
                      value={ts.titleColor}
                      onChange={(e) => updateTextSettings({ titleColor: e.target.value })}
                      className="h-5 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                    />
                  </div>
                </div>
              </div>

              {/* Subtitle Typography Controls */}
              {ts.showSubtitle && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2.5">
                  <div>
                    <label
                      htmlFor="subtitle-font-family"
                      className="block text-[11px] font-semibold text-slate-700 mb-1"
                    >
                      فونت متن توضیحات
                    </label>
                    <select
                      id="subtitle-font-family"
                      value={ts.subtitleFontFamily}
                      onChange={(e) =>
                        updateTextSettings({
                          subtitleFontFamily: e.target.value as BlueSectionTextSettings['subtitleFontFamily'],
                        })
                      }
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                    >
                      {POSTER_FONT_OPTIONS.map((font) => (
                        <option key={font.id} value={font.id}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <label htmlFor="subtitle-font-size" className="font-semibold text-slate-700">
                        اندازه فونت توضیحات
                      </label>
                      <span dir="ltr" className="font-mono-code font-bold text-blue-700 tabular-nums">
                        {ts.subtitleFontSize}px
                      </span>
                    </div>
                    <input
                      id="subtitle-font-size"
                      type="range"
                      min={13}
                      max={28}
                      step={0.5}
                      value={ts.subtitleFontSize}
                      onChange={(e) =>
                        updateTextSettings({ subtitleFontSize: Number(e.target.value) })
                      }
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-700">ضخامت متن</span>
                    <div className="grid grid-cols-3 gap-1">
                      {([
                        { w: 400, label: 'ظریف' },
                        { w: 500, label: 'متوسط' },
                        { w: 700, label: 'ضخیم' },
                      ] as const).map((item) => (
                        <button
                          key={item.w}
                          type="button"
                          aria-pressed={ts.subtitleWeight === item.w}
                          onClick={() => updateTextSettings({ subtitleWeight: item.w })}
                          className={`h-6 rounded border px-2 text-[10px] font-semibold ${
                            ts.subtitleWeight === item.w
                              ? 'border-blue-600 bg-blue-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-700">رنگ توضیحات</span>
                    <div className="flex items-center gap-1.5">
                      {TEXT_COLOR_SWATCHES.map((sw) => {
                        const active = ts.subtitleColor.toUpperCase() === sw.color;
                        return (
                          <button
                            key={sw.color}
                            type="button"
                            aria-label={`رنگ توضیحات ${sw.label}`}
                            aria-pressed={active}
                            onClick={() => updateTextSettings({ subtitleColor: sw.color })}
                            className={`h-5 w-5 rounded border transition-transform ${
                              active
                                ? 'border-blue-600 ring-2 ring-blue-600/30 scale-110'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: sw.color }}
                          />
                        );
                      })}
                      <input
                        type="color"
                        aria-label="انتخاب رنگ دلخواه توضیحات"
                        value={ts.subtitleColor}
                        onChange={(e) => updateTextSettings({ subtitleColor: e.target.value })}
                        className="h-5 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Alignment, Shadow, Line-Height, Gap & Vertical Offset */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-700">تراز متن</span>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'right', label: 'راست', Icon: AlignRight },
                      { id: 'center', label: 'وسط', Icon: AlignCenter },
                      { id: 'left', label: 'چپ', Icon: AlignLeft },
                    ] as Array<{ id: PosterTextAlign; label: string; Icon: typeof AlignCenter }>).map(
                      ({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={ts.textAlign === id}
                          onClick={() => updateTextSettings({ textAlign: id })}
                          className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[10px] font-semibold ${
                            ts.textAlign === id
                              ? 'border-blue-600 bg-blue-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="h-3 w-3" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-700">سایه متن</span>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'none', label: 'خاموش' },
                      { id: 'soft', label: 'نرم' },
                      { id: 'strong', label: 'قوی' },
                    ] as Array<{ id: PosterTextShadow; label: string }>).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={ts.textShadow === item.id}
                        onClick={() => updateTextSettings({ textShadow: item.id })}
                        className={`h-7 rounded border px-2.5 text-[10px] font-semibold ${
                          ts.textShadow === item.id
                            ? 'border-blue-600 bg-blue-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <label htmlFor="text-line-height" className="font-semibold text-slate-700">
                        فاصله خطوط
                      </label>
                      <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                        {ts.lineHeight}
                      </span>
                    </div>
                    <input
                      id="text-line-height"
                      type="range"
                      min={1.15}
                      max={1.9}
                      step={0.05}
                      value={ts.lineHeight}
                      onChange={(e) => updateTextSettings({ lineHeight: Number(e.target.value) })}
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <label htmlFor="text-title-gap" className="font-semibold text-slate-700">
                        فاصله تیتر و متن
                      </label>
                      <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                        {ts.titleSubtitleGap}px
                      </span>
                    </div>
                    <input
                      id="text-title-gap"
                      type="range"
                      min={2}
                      max={24}
                      step={1}
                      value={ts.titleSubtitleGap}
                      onChange={(e) =>
                        updateTextSettings({ titleSubtitleGap: Number(e.target.value) })
                      }
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="text-vertical-offset" className="font-semibold text-slate-700">
                      جابجایی عمودی در کادر آبی
                    </label>
                    <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                      {ts.verticalOffset}px
                    </span>
                  </div>
                  <input
                    id="text-vertical-offset"
                    type="range"
                    min={-28}
                    max={28}
                    step={2}
                    value={ts.verticalOffset}
                    onChange={(e) =>
                      updateTextSettings({ verticalOffset: Number(e.target.value) })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {!isFramedTemplate && (
              <>
                <div>
                  <label htmlFor="poster-kicker" className="block text-xs font-semibold text-slate-700 mb-1">
                    سرتیتر رویداد
                  </label>
                  <input
                    id="poster-kicker"
                    type="text"
                    value={data.kicker}
                    onChange={(e) => onChangeData({ kicker: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="poster-goal" className="block text-xs font-semibold text-slate-700 mb-1">
                    هدف دوره و توضیحات
                  </label>
                  <textarea
                    id="poster-goal"
                    rows={3}
                    value={data.goalText}
                    onChange={(e) => onChangeData({ goalText: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="poster-topics" className="block text-xs font-semibold text-slate-700 mb-1">
                    محورهای کلاس (هر محور در یک خط)
                  </label>
                  <textarea
                    id="poster-topics"
                    rows={4}
                    value={data.topicsText}
                    onChange={(e) => onChangeData({ topicsText: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* Template Switcher & Custom Templates */}
            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-slate-800">انتخاب قالب پوستر</h2>
                <button
                  type="button"
                  onClick={onOpenAddTemplate}
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-blue-700 px-2.5 text-[11px] font-bold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>افزودن قالب جدید</span>
                </button>
              </div>

              {customTemplates.length > 0 && (
                <div className="space-y-1.5">
                  <span className="block text-[10px] font-bold text-slate-500">
                    قالب‌های اضافه‌شده توسط شما ({customTemplates.length})
                  </span>
                  {customTemplates.map((tpl) => {
                    const selected = data.template === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className={`flex items-center gap-2 rounded-lg border p-2 transition-colors ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onChangeData({ template: tpl.id })}
                          className="flex flex-1 items-center gap-2.5 text-right min-w-0"
                        >
                          <img
                            src={tpl.backgroundSrc}
                            alt={tpl.name}
                            className="h-10 w-8 rounded border border-slate-200 object-cover shrink-0 bg-slate-100"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {tpl.name}
                              </span>
                              {selected && (
                                <span className="text-[10px] font-semibold text-blue-700 shrink-0">
                                  فعال
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500">
                              {tpl.photoRects.length} کادر عکس · قالب سفارشی
                            </p>
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`ویرایش چیدمان قالب ${tpl.name}`}
                            title="تنظیم کادرها"
                            onClick={() => onEditCustomTemplate(tpl)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`حذف قالب ${tpl.name}`}
                            title="حذف قالب"
                            onClick={() => onDeleteCustomTemplate(tpl.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2">
                {TEMPLATES.map((tpl) => {
                  const selected = data.template === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChangeData({ template: tpl.id })}
                      className={`w-full text-right rounded-lg border p-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{tpl.label}</span>
                        {selected && (
                          <span className="text-[11px] font-semibold text-blue-700">فعال</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">{tpl.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'design' && (
          <div className="space-y-5">
            <PhotoEditorControls
              labPhotos={labPhotos}
              photoSlots={data.photoSlots}
              activeSlotCount={
                isClassicTripleTemplate
                  ? ct.headerMode === 'photo'
                    ? 4
                    : 3
                  : activeCustomTemplate
                    ? activeCustomTemplate.photoRects.length
                    : 5
              }
              selectedSlotIndex={selectedSlotIndex}
              onSelectSlot={onSelectSlot}
              onUpdateSlot={onUpdateSlot}
              onSwapSlots={onSwapSlots}
              onApplyAdjustmentsToAll={onApplyAdjustmentsToAll}
              onClearSlotPhoto={onClearSlotPhoto}
              onAddLibraryPhotos={onAddLibraryPhotos}
              onReplaceLibraryPhoto={onReplaceLibraryPhoto}
              onDeleteLibraryPhoto={onDeleteLibraryPhoto}
              onClearAllPhotos={onClearAllPhotos}
              onRestoreDefaultPhotos={onRestoreDefaultPhotos}
              onInspectPhoto={onInspectPhoto}
              onOpenSourceEditor={onOpenSourceEditor}
              onRevertSlotSource={onRevertSlotSource}
            />

            {!isFramedTemplate && (
              <div className="border-t border-slate-200 pt-4">
                <h2 className="text-xs font-bold text-slate-800 mb-2">پالت رنگ تاکیدی</h2>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(ACCENT_PALETTES) as PosterAccentId[]).map((accentId) => {
                    const pal = ACCENT_PALETTES[accentId];
                    const active = data.accent === accentId;
                    return (
                      <button
                        key={accentId}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeData({ accent: accentId })}
                        className={`flex h-10 items-center gap-2.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                          active
                            ? 'border-slate-900 bg-slate-50 font-bold text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: pal.primary }}
                        />
                        <span className="truncate">{pal.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'overlays' && (
          <OverlaysControls
            overlays={(data.overlays ?? []).filter(
              (overlay) => !overlay.sourceTemplateId || overlay.sourceTemplateId === activeCustomTemplate?.id,
            )}
            selectedOverlayId={selectedOverlayId}
            onSelectOverlay={onSelectOverlay}
            onAddOverlay={onAddOverlay}
            onUpdateOverlay={onUpdateOverlay}
            onRemoveOverlay={onRemoveOverlay}
            onMoveOverlayOrder={onMoveOverlayOrder}
          />
        )}

        {activeTab === 'ai' && (
          <AiImageGeneratorPanel
            posterData={data}
            resolution={resolution}
            onChangeResolution={onChangeResolution}
            onApplyImageToPoster={(url) => {
              onUpdateSlot(selectedSlotIndex, { src: url });
              onChangeData({ aiBackgroundUrl: url });
            }}
            onClearAiImage={() => onChangeData({ aiBackgroundUrl: null })}
          />
        )}
      </div>
    </aside>
  );
}
