import { useRef, type ChangeEvent } from 'react';
import { ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import {
  DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS,
  UNIVERSITY_COLOR_PRESETS,
  type UniversityTemplateSettings,
} from '../utils/posterConfig';

interface UniversityTemplateControlsProps {
  settings: UniversityTemplateSettings;
  onChange: (patch: Partial<UniversityTemplateSettings>) => void;
  onReset: () => void;
}

export function UniversityTemplateControls({
  settings,
  onChange,
  onReset,
}: UniversityTemplateControlsProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ universityLogoSrc: reader.result, showUniversityLogoBox: true });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Header Notice + Reset */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/75 px-3 py-2 text-xs text-blue-950">
        <span>تنظیمات اختصاصی قالب ۵ عکسی دانشگاهی ICPC</span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-blue-200 bg-white px-2 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 shrink-0"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>بازنشانی قالب</span>
        </button>
      </div>

      {/* 1. Theme Colors & Photo Dividers */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-3">
        <h2 className="text-xs font-bold text-slate-900">رنگ‌بندی قالب و خطوط جداکننده</h2>

        <div className="grid grid-cols-2 gap-1.5">
          {UNIVERSITY_COLOR_PRESETS.map((preset) => {
            const active =
              settings.navyColor.toUpperCase() === preset.navyColor.toUpperCase() &&
              settings.goldColor.toUpperCase() === preset.goldColor.toUpperCase();
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({ navyColor: preset.navyColor, goldColor: preset.goldColor })
                }
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-right text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-blue-600 bg-white text-blue-900 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center shrink-0">
                  <span
                    className="h-3.5 w-3.5 rounded-r-full border border-slate-300"
                    style={{ backgroundColor: preset.navyColor }}
                  />
                  <span
                    className="h-3.5 w-3.5 rounded-l-full border border-slate-300 -mr-1"
                    style={{ backgroundColor: preset.goldColor }}
                  />
                </span>
                <span className="truncate">{preset.name}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <label className="flex flex-col gap-1 text-[10px] font-semibold text-slate-700">
            <span>رنگ سرمه‌ای / پلاک</span>
            <input
              type="color"
              aria-label="رنگ پس‌زمینه هدر و پلاک"
              value={settings.navyColor}
              onChange={(e) => onChange({ navyColor: e.target.value })}
              className="h-7 w-full cursor-pointer rounded border border-slate-300 bg-white p-0.5"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-semibold text-slate-700">
            <span>رنگ طلایی / تاکید</span>
            <input
              type="color"
              aria-label="رنگ نوار طلایی و نشان مدرس"
              value={settings.goldColor}
              onChange={(e) => onChange({ goldColor: e.target.value })}
              className="h-7 w-full cursor-pointer rounded border border-slate-300 bg-white p-0.5"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-semibold text-slate-700">
            <span>خط جداکننده عکس‌ها</span>
            <input
              type="color"
              aria-label="رنگ خط جداکننده کادر عکس‌ها"
              value={settings.dividerColor}
              onChange={(e) => onChange({ dividerColor: e.target.value })}
              className="h-7 w-full cursor-pointer rounded border border-slate-300 bg-white p-0.5"
            />
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <label htmlFor="univ-divider-width" className="font-semibold text-slate-700">
              ضخامت خط جداکننده بین کادرها
            </label>
            <span dir="ltr" className="font-mono-code font-bold text-blue-700 tabular-nums">
              {settings.dividerWidth}px
            </span>
          </div>
          <input
            id="univ-divider-width"
            type="range"
            min={0}
            max={24}
            step={1}
            value={settings.dividerWidth}
            onChange={(e) => onChange({ dividerWidth: Number(e.target.value) })}
            className="w-full accent-blue-700 cursor-pointer"
          />
        </div>
      </div>

      {/* 2. Top Header & University Logo */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-900">بخش بالای پوستر (هدر و لوگو)</h2>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showIcpcHeaderLogo}
              onChange={(e) => onChange({ showIcpcHeaderLogo: e.target.checked })}
              className="accent-blue-700"
            />
            <span>نشان ICPC</span>
          </label>
        </div>

        <div>
          <label htmlFor="univ-title" className="block text-[11px] font-semibold text-slate-700 mb-1">
            عنوان دانشگاه
          </label>
          <input
            id="univ-title"
            type="text"
            value={settings.universityTitle}
            onChange={(e) => onChange({ universityTitle: e.target.value })}
            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="univ-faculty" className="block text-[11px] font-semibold text-slate-700 mb-1">
            عنوان دانشکده / واحد
          </label>
          <input
            id="univ-faculty"
            type="text"
            value={settings.facultyTitle}
            onChange={(e) => onChange({ facultyTitle: e.target.value })}
            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* University Logo Upload Slot */}
        <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showUniversityLogoBox}
                onChange={(e) => onChange({ showUniversityLogoBox: e.target.checked })}
                className="accent-blue-700"
              />
              <span>نمایش کادر لوگوی دانشگاه</span>
            </label>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-blue-700 px-2 text-[11px] font-semibold text-white hover:bg-blue-800"
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{settings.universityLogoSrc ? 'تغییر لوگو' : 'آپلود لوگو'}</span>
              </button>
              {settings.universityLogoSrc && (
                <button
                  type="button"
                  aria-label="حذف لوگوی دانشگاه"
                  onClick={() => onChange({ universityLogoSrc: '' })}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              aria-label="انتخاب فایل لوگوی دانشگاه"
              onChange={handleUploadLogo}
              className="hidden"
            />
          </div>

          {!settings.universityLogoSrc && settings.showUniversityLogoBox && (
            <input
              type="text"
              aria-label="متن جایگزین کادر لوگوی دانشگاه"
              value={settings.universityLogoLabel}
              onChange={(e) => onChange({ universityLogoLabel: e.target.value })}
              placeholder={DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS.universityLogoLabel}
              className="h-8 w-full rounded border border-slate-200 bg-white px-2 text-[11px] text-slate-700 focus:border-blue-600 focus:outline-none"
            />
          )}
        </div>
      </div>

      {/* 3. Floating Center Plaque */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-900">پلاک مرکزی (عنوان مسابقه و مدرس)</h2>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showCenterIcon}
              onChange={(e) => onChange({ showCenterIcon: e.target.checked })}
              className="accent-blue-700"
            />
            <span>آیکون کدنویسی</span>
          </label>
        </div>

        <div>
          <label htmlFor="univ-plaque-title" className="block text-[11px] font-semibold text-slate-700 mb-1">
            عنوان پلاک
          </label>
          <input
            id="univ-plaque-title"
            type="text"
            value={settings.plaqueTitle}
            onChange={(e) => onChange({ plaqueTitle: e.target.value })}
            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label htmlFor="univ-highlight" className="block text-[11px] font-semibold text-slate-700 mb-1">
              عنوان برجسته طلایی
            </label>
            <input
              id="univ-highlight"
              type="text"
              dir="ltr"
              value={settings.eventHighlight}
              onChange={(e) => onChange({ eventHighlight: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-center font-mono-code text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="flex items-end pb-1.5">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showHighlightLines}
                onChange={(e) => onChange({ showHighlightLines: e.target.checked })}
                className="accent-blue-700"
              />
              <span>خطوط طلایی طرفین</span>
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="univ-instructor" className="block text-[11px] font-semibold text-slate-700">
              نشان مدرس / کادر طلایی پایین پلاک
            </label>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showInstructorBadge}
                onChange={(e) => onChange({ showInstructorBadge: e.target.checked })}
                className="accent-blue-700"
              />
              <span>نمایش نشان</span>
            </label>
          </div>
          {settings.showInstructorBadge && (
            <input
              id="univ-instructor"
              type="text"
              value={settings.instructorText}
              onChange={(e) => onChange({ instructorText: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          )}
        </div>
      </div>

      {/* 4. Bottom Footer & Slogan */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-900">فوتر پایین پوستر (شعار پایانی)</h2>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showFooterIcons}
              onChange={(e) => onChange({ showFooterIcons: e.target.checked })}
              className="accent-blue-700"
            />
            <span>آیکون‌های سه‌گانه</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="univ-footer-head" className="block text-[11px] font-semibold text-slate-700 mb-1">
              شروع شعار (سفید)
            </label>
            <input
              id="univ-footer-head"
              type="text"
              value={settings.footerHeadline}
              onChange={(e) => onChange({ footerHeadline: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="univ-footer-gold" className="block text-[11px] font-semibold text-slate-700 mb-1">
              کلمه کلیدی (طلایی)
            </label>
            <input
              id="univ-footer-gold"
              type="text"
              value={settings.footerHighlight}
              onChange={(e) => onChange({ footerHighlight: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="univ-footer-sub" className="block text-[11px] font-semibold text-slate-700 mb-1">
            زیرنویس فوتر
          </label>
          <input
            id="univ-footer-sub"
            type="text"
            value={settings.footerSubtitle}
            onChange={(e) => onChange({ footerSubtitle: e.target.value })}
            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
