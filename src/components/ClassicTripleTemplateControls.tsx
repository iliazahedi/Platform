import { useRef, type ChangeEvent } from 'react';
import { ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import {
  type ClassicTripleHeaderMode,
  type ClassicTripleTemplateSettings,
} from '../utils/posterConfig';

interface ClassicTripleTemplateControlsProps {
  settings: ClassicTripleTemplateSettings;
  onChange: (patch: Partial<ClassicTripleTemplateSettings>) => void;
  onReset: () => void;
  onSelectHeaderPhotoSlot: () => void;
}

const HEADER_MODES: Array<{ id: ClassicTripleHeaderMode; label: string }> = [
  { id: 'text', label: 'متن و لوگو' },
  { id: 'logo', label: 'فقط لوگو' },
  { id: 'photo', label: 'عکس کادر ۴' },
  { id: 'empty', label: 'خالی' },
];

export function ClassicTripleTemplateControls({
  settings,
  onChange,
  onReset,
  onSelectHeaderPhotoSlot,
}: ClassicTripleTemplateControlsProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          headerLogoSrc: reader.result,
          headerMode: settings.headerMode === 'empty' || settings.headerMode === 'photo' ? 'logo' : settings.headerMode,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/75 px-3 py-2 text-xs text-blue-950">
        <span>تنظیمات قالب ۳ کادره طلایی و سرمه‌ای</span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-blue-200 bg-white px-2 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 shrink-0"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>بازنشانی قالب</span>
        </button>
      </div>

      {/* 1. Top Box: Logo / Header Settings */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-slate-900">کادر بالا (محل لوگو یا سربرگ)</h2>
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
          {HEADER_MODES.map((mode) => {
            const active = settings.headerMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ headerMode: mode.id })}
                className={`h-7 rounded-md px-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {(settings.headerMode === 'text' || settings.headerMode === 'logo') && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-2">
            <span className="text-[11px] font-semibold text-slate-700">
              {settings.headerLogoSrc ? 'لوگو بارگذاری شده است' : 'آپلود تصویر لوگو (PNG/JPG)'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-blue-700 px-2.5 text-[11px] font-semibold text-white hover:bg-blue-800"
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{settings.headerLogoSrc ? 'تغییر لوگو' : 'آپلود لوگو'}</span>
              </button>
              {settings.headerLogoSrc && (
                <button
                  type="button"
                  aria-label="حذف لوگوی سربرگ"
                  onClick={() => onChange({ headerLogoSrc: '' })}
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
              aria-label="انتخاب فایل لوگوی کادر بالا"
              onChange={handleUploadLogo}
              className="hidden"
            />
          </div>
        )}

        {settings.headerMode === 'text' && (
          <div className="space-y-2 pt-0.5">
            <div>
              <label htmlFor="ct-header-badge" className="block text-[11px] font-semibold text-slate-700 mb-1">
                سرتیتر کوچک بالای کادر
              </label>
              <input
                id="ct-header-badge"
                type="text"
                value={settings.headerBadgeText}
                onChange={(e) => onChange({ headerBadgeText: e.target.value })}
                className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ct-header-title" className="block text-[11px] font-semibold text-slate-700 mb-1">
                عنوان سربرگ
              </label>
              <input
                id="ct-header-title"
                type="text"
                value={settings.headerTitle}
                onChange={(e) => onChange({ headerTitle: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ct-header-subtitle" className="block text-[11px] font-semibold text-slate-700 mb-1">
                توضیح سربرگ
              </label>
              <input
                id="ct-header-subtitle"
                type="text"
                value={settings.headerSubtitle}
                onChange={(e) => onChange({ headerSubtitle: e.target.value })}
                className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[11px] font-semibold text-slate-700">رنگ متن سربرگ</span>
              <input
                type="color"
                aria-label="رنگ متن کادر بالا"
                value={settings.headerTextColor}
                onChange={(e) => onChange({ headerTextColor: e.target.value })}
                className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0"
              />
            </div>
          </div>
        )}

        {settings.headerMode === 'photo' && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-700">
            <span>عکس از کادر ۴ داخل این بخش نمایش داده می‌شود.</span>
            <button
              type="button"
              onClick={onSelectHeaderPhotoSlot}
              className="h-7 rounded-md bg-blue-700 px-2.5 font-semibold text-white hover:bg-blue-800 shrink-0"
            >
              تنظیم عکس
            </button>
          </div>
        )}
      </div>

      {/* 2. Center Navy Plaque: Title & Date/Location */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-slate-900">بخش سرمه‌ای وسط (عنوان و زیرعنوان)</h2>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showGoldSideLines}
              onChange={(e) => onChange({ showGoldSideLines: e.target.checked })}
              className="accent-blue-700"
            />
            <span>خطوط طلایی طرفین</span>
          </label>
        </div>

        <div>
          <label htmlFor="ct-banner-title" className="block text-[11px] font-semibold text-slate-700 mb-1">
            عنوان پوستر
          </label>
          <input
            id="ct-banner-title"
            type="text"
            value={settings.bannerTitle}
            onChange={(e) => onChange({ bannerTitle: e.target.value })}
            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="ct-banner-sub" className="block text-[11px] font-semibold text-slate-700">
              زیرعنوان یا تاریخ و مکان
            </label>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showBannerSubtitle}
                onChange={(e) => onChange({ showBannerSubtitle: e.target.checked })}
                className="accent-blue-700"
              />
              <span>نمایش</span>
            </label>
          </div>
          {settings.showBannerSubtitle && (
            <input
              id="ct-banner-sub"
              type="text"
              value={settings.bannerSubtitle}
              onChange={(e) => onChange({ bannerSubtitle: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          )}
        </div>
      </div>

      {/* 3. Bottom Navy Footer Text */}
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-900">بخش پایانی (اطلاعات تماس یا فراخوان)</h2>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showFooterText}
              onChange={(e) => onChange({ showFooterText: e.target.checked })}
              className="accent-blue-700"
            />
            <span>نمایش متن</span>
          </label>
        </div>

        {settings.showFooterText && (
          <div className="flex items-center gap-2">
            <input
              id="ct-footer-text"
              aria-label="متن پایانی یا اطلاعات تماس"
              type="text"
              value={settings.footerText}
              onChange={(e) => onChange({ footerText: e.target.value })}
              className="h-9 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <input
              type="color"
              aria-label="رنگ متن پایانی"
              value={settings.footerTextColor}
              onChange={(e) => onChange({ footerTextColor: e.target.value })}
              className="h-9 w-9 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5 shrink-0"
            />
          </div>
        )}
      </div>
    </div>
  );
}
