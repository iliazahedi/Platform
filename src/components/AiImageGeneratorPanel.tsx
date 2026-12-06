import { useState } from 'react';
import { Download, ImagePlus, RefreshCw, Check, AlertCircle } from 'lucide-react';
import {
  buildPosterAiPrompt,
  getExportDimensions,
  UPLOADED_LAB_PHOTOS,
  type AspectRatioOption,
  type ImageResolution,
  type PosterData,
} from '../utils/posterConfig';

interface AiImageGeneratorPanelProps {
  posterData: PosterData;
  resolution: ImageResolution;
  onChangeResolution: (res: ImageResolution) => void;
  onApplyImageToPoster: (imageUrl: string) => void;
  onClearAiImage: () => void;
}

const RESOLUTIONS: ImageResolution[] = ['1K', '2K', '4K'];
const ASPECT_RATIOS: Array<{ id: AspectRatioOption; label: string }> = [
  { id: '2:3', label: '2:3 قالب پوستر' },
  { id: '3:4', label: '3:4 عمودی پوستر' },
  { id: '4:3', label: '4:3 افقی' },
  { id: '1:1', label: '1:1 مربعی' },
  { id: '16:9', label: '16:9 عریض' },
  { id: '9:16', label: '9:16 استوری' },
];

export function AiImageGeneratorPanel({
  posterData,
  resolution,
  onChangeResolution,
  onApplyImageToPoster,
  onClearAiImage,
}: AiImageGeneratorPanelProps) {
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('3:4');
  const [prompt, setPrompt] = useState<string>(() =>
    buildPosterAiPrompt(posterData, 'editorial academic Swiss poster design'),
  );
  const [selectedRefs, setSelectedRefs] = useState<string[]>([UPLOADED_LAB_PHOTOS[0].src]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedMeta, setGeneratedMeta] = useState<{
    size: ImageResolution;
    ratio: AspectRatioOption;
  } | null>(null);

  const dims = getExportDimensions(resolution, aspectRatio);

  const toggleRefPhoto = (src: string) => {
    setSelectedRefs((prev) => {
      if (prev.includes(src)) {
        return prev.filter((item) => item !== src);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), src];
      }
      return [...prev, src];
    });
  };

  const handleRebuildPrompt = () => {
    setPrompt(buildPosterAiPrompt(posterData, 'modern architectural competitive programming poster'));
  };

  const handleGenerate = async () => {
    setErrorMessage(null);
    if (prompt.trim().length < 5) {
      setErrorMessage('لطفاً متن پرامپت را با حداقل ۵ کاراکتر وارد کنید.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          imageSize: resolution,
          aspectRatio,
          referenceImagePaths: selectedRefs,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(payload.error || 'تولید تصویر با خطا مواجه شد.');
        return;
      }

      if (payload.imageUrl) {
        setGeneratedImageUrl(payload.imageUrl);
        setGeneratedMeta({ size: resolution, ratio: aspectRatio });
      } else {
        setErrorMessage('پاسخی شامل تصویر از مدل دریافت نشد.');
      }
    } catch {
      setErrorMessage('خطای شبکه در ارتباط با سرور تولید تصویر.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadGenerated = () => {
    if (!generatedImageUrl) return;
    const link = document.createElement('a');
    link.href = generatedImageUrl;
    link.download = `icpc-gemini-${generatedMeta?.size ?? resolution}.png`;
    link.click();
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-sm font-bold text-slate-900">تولید تصویر با هوش مصنوعی</h2>
        <p className="mt-1 text-xs text-slate-500 leading-relaxed">
          مدل <span dir="ltr" className="font-mono-code text-slate-700">gemini-3-pro-image-preview</span>{' '}
          برای خلق تصویر زمینه یا پوستر اختصاصی در ابعاد 1K، 2K و 4K
        </p>
      </div>

      {/* Resolution Selector: 1K / 2K / 4K */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-semibold text-slate-700">دقت و ابعاد خروجی (Resolution)</label>
          <span dir="ltr" className="font-mono-code text-[11px] text-slate-500 tabular-nums">
            {dims.width} × {dims.height} px
          </span>
        </div>
        <div
          role="group"
          aria-label="انتخاب کیفیت تصویر"
          className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
        >
          {RESOLUTIONS.map((size) => {
            const active = resolution === size;
            return (
              <button
                key={size}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeResolution(size)}
                className={`h-10 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Aspect Ratio Selector */}
      <div>
        <label htmlFor="ai-aspect-ratio" className="block text-xs font-semibold text-slate-700 mb-1.5">
          نسبت تصویر (Aspect Ratio)
        </label>
        <select
          id="ai-aspect-ratio"
          value={aspectRatio}
          onChange={(e) => setAspectRatio(e.target.value as AspectRatioOption)}
          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
        >
          {ASPECT_RATIOS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Prompt Input */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="ai-prompt-input" className="text-xs font-semibold text-slate-700">
            توضیح تصویر (Prompt)
          </label>
          <button
            type="button"
            onClick={handleRebuildPrompt}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>به‌روزرسانی از متن پوستر</span>
          </button>
        </div>
        <textarea
          id="ai-prompt-input"
          dir="ltr"
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the ICPC workshop poster artwork..."
          className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
        />
      </div>

      {/* Reference Lab Photos */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-slate-700">
            عکس‌های مرجع کلاس (حداکثر ۳ مورد)
          </span>
          <span className="text-[11px] text-slate-500 tabular-nums">
            {selectedRefs.length} انتخاب‌شده
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {UPLOADED_LAB_PHOTOS.map((photo) => {
            const isSelected = selectedRefs.includes(photo.src);
            return (
              <button
                key={photo.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`انتخاب ${photo.title} به عنوان مرجع`}
                onClick={() => toggleRefPhoto(photo.src)}
                className={`relative aspect-square overflow-hidden rounded-md border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-600/30'
                    : 'border-slate-200 opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={photo.src}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                {isSelected && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-700 text-white">
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Generate CTA */}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={isLoading}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {isLoading
            ? `در حال تولید تصویر (${resolution})...`
            : `ساخت تصویر با Gemini (${resolution})`}
        </span>
      </button>

      {/* Error Display */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
          <div>{errorMessage}</div>
        </div>
      )}

      {/* Generated Image Result */}
      {generatedImageUrl && (
        <div className="space-y-2.5 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">تصویر تولیدشده</span>
            {generatedMeta && (
              <span dir="ltr" className="font-mono-code text-[11px] text-slate-500">
                {generatedMeta.size} · {generatedMeta.ratio}
              </span>
            )}
          </div>
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            <img
              src={generatedImageUrl}
              alt="تصویر تولیدشده توسط Gemini 3 Pro Image"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-cover"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onApplyImageToPoster(generatedImageUrl)}
              className="h-10 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              اعمال در پوستر
            </button>
            <button
              type="button"
              onClick={handleDownloadGenerated}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ذخیره تصویر</span>
            </button>
          </div>
        </div>
      )}

      {posterData.aiBackgroundUrl && (
        <button
          type="button"
          onClick={onClearAiImage}
          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          بازگشت به عکس واقعی کارگاه در پوستر
        </button>
      )}
    </div>
  );
}
