import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, ImagePlus, Plus, Sparkles, Trash2, Upload, X } from 'lucide-react';
import {
  buildCustomTemplatePresetRects,
  clampBoxRect,
  type CustomPosterTemplate,
  type CustomTemplatePresetId,
  type CustomTemplateStyleProfile,
  type TemplateBoxRect,
  type TemplateTextRegion,
} from '../utils/posterConfig';

interface CustomTemplateModalProps {
  isOpen: boolean;
  editingTemplate?: CustomPosterTemplate | null;
  onClose: () => void;
  onSave: (template: CustomPosterTemplate) => void;
}

type ActiveTarget = { kind: 'text' } | { kind: 'photo'; index: number } | { kind: 'region'; index: number };

export function CustomTemplateModal({
  isOpen,
  editingTemplate,
  onClose,
  onSave,
}: CustomTemplateModalProps) {
  const [name, setName] = useState('قالب جدید پوستر');
  const [backgroundSrc, setBackgroundSrc] = useState<string>('');
  const [naturalWidth, setNaturalWidth] = useState(1023);
  const [naturalHeight, setNaturalHeight] = useState(1537);
  const [showTextBox, setShowTextBox] = useState(true);
  const [textRect, setTextRect] = useState<TemplateBoxRect>(() => ({
    ...buildCustomTemplatePresetRects('two-frame').textRect,
  }));
  const [photoRects, setPhotoRects] = useState<TemplateBoxRect[]>(() =>
    buildCustomTemplatePresetRects('two-frame').photoRects.map((r) => ({ ...r })),
  );
  const [activeTarget, setActiveTarget] = useState<ActiveTarget>({ kind: 'photo', index: 0 });
  const [error, setError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisSummary, setAnalysisSummary] = useState('');
  const [analysisConfidence, setAnalysisConfidence] = useState<number | null>(null);
  const [additionalTextRegions, setAdditionalTextRegions] = useState<TemplateTextRegion[]>([]);
  const [styleProfile, setStyleProfile] = useState<Partial<CustomTemplateStyleProfile>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    target: ActiveTarget;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    startRect: TemplateBoxRect;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
    if (editingTemplate) {
      setName(editingTemplate.name);
      setBackgroundSrc(editingTemplate.backgroundSrc);
      setNaturalWidth(editingTemplate.naturalWidth);
      setNaturalHeight(editingTemplate.naturalHeight);
      setShowTextBox(editingTemplate.showTextBox);
      setTextRect({ ...editingTemplate.textRect });
      setPhotoRects(editingTemplate.photoRects.map((r) => ({ ...r })));
      setAdditionalTextRegions((editingTemplate.additionalTextRegions ?? []).map((r) => ({ ...r })));
      setStyleProfile(editingTemplate.styleProfile ?? {});
      setAnalysisSummary(editingTemplate.analysisSummary ?? '');
      setAnalysisConfidence(editingTemplate.analysisConfidence ?? null);
      setActiveTarget(
        editingTemplate.photoRects.length > 0 ? { kind: 'photo', index: 0 } : { kind: 'text' },
      );
    } else {
      const def = buildCustomTemplatePresetRects('two-frame');
      setName('قالب جدید پوستر');
      setBackgroundSrc('');
      setNaturalWidth(1023);
      setNaturalHeight(1537);
      setShowTextBox(true);
      setTextRect({ ...def.textRect });
      setPhotoRects(def.photoRects.map((r) => ({ ...r })));
      setAdditionalTextRegions([]);
      setStyleProfile({});
      setAnalysisSummary('');
      setAnalysisConfidence(null);
      setActiveTarget({ kind: 'photo', index: 0 });
    }
  }, [isOpen, editingTemplate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleUploadTemplateImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        setBackgroundSrc(dataUrl);
        setNaturalWidth(img.naturalWidth || 1023);
        setNaturalHeight(img.naturalHeight || 1537);
        setAnalysisSummary('');
        setAnalysisConfidence(null);
        setAnalysisError(null);
        setAdditionalTextRegions([]);
        setStyleProfile({});
        if (name === 'قالب جدید پوستر' && file.name) {
          const clean = file.name.replace(/\.[^.]+$/, '').slice(0, 32);
          if (clean) setName(clean);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyPreset = (preset: CustomTemplatePresetId) => {
    const res = buildCustomTemplatePresetRects(preset);
    setTextRect({ ...res.textRect });
    setPhotoRects(res.photoRects.map((r) => ({ ...r })));
    setAdditionalTextRegions([]);
    setActiveTarget({ kind: 'photo', index: 0 });
  };

  const getActiveRect = (): TemplateBoxRect | null => {
    if (activeTarget.kind === 'text') return textRect;
    if (activeTarget.kind === 'photo') return photoRects[activeTarget.index] ?? null;
    return additionalTextRegions[activeTarget.index] ?? null;
  };

  const updateActiveRect = (patch: Partial<TemplateBoxRect>) => {
    if (activeTarget.kind === 'text') {
      setTextRect((prev) => clampBoxRect({ ...prev, ...patch }));
      return;
    }
    if (activeTarget.kind === 'photo') {
      setPhotoRects((prev) =>
        prev.map((rect, idx) =>
          idx === activeTarget.index ? clampBoxRect({ ...rect, ...patch }) : rect,
        ),
      );
      return;
    }
    setAdditionalTextRegions((prev) => prev.map((region, idx) =>
      idx === activeTarget.index ? { ...region, ...clampBoxRect({ ...region, ...patch }) } : region,
    ));
  };

  const getStagePct = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
  };

  const startDrag = (
    target: ActiveTarget,
    mode: 'move' | 'resize',
    startRect: TemplateBoxRect,
    e: ReactPointerEvent<HTMLElement>,
  ) => {
    e.stopPropagation();
    stageRef.current?.setPointerCapture(e.pointerId);
    setActiveTarget(target);
    const pt = getStagePct(e);
    dragRef.current = {
      target,
      mode,
      startX: pt.x,
      startY: pt.y,
      startRect: { ...startRect },
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = getStagePct(e);
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;
    const base = drag.startRect;

    const nextRect =
      drag.mode === 'move'
        ? clampBoxRect({
            ...base,
            x: Math.min(100 - base.width, Math.max(0, base.x + dx)),
            y: Math.min(100 - base.height, Math.max(0, base.y + dy)),
          })
        : clampBoxRect({
            ...base,
            width: base.width + dx,
            height: base.height + dy,
          });

    if (drag.target.kind === 'text') {
      setTextRect(nextRect);
    } else if (drag.target.kind === 'photo') {
      const idx = drag.target.index;
      setPhotoRects((prev) => prev.map((r, i) => (i === idx ? nextRect : r)));
    } else {
      const idx = drag.target.index;
      setAdditionalTextRegions((prev) => prev.map((r, i) => (i === idx ? { ...r, ...nextRect } : r)));
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleAddPhotoFrame = () => {
    if (photoRects.length >= 5) return;
    const offset = photoRects.length * 6;
    const nextRect = clampBoxRect({
      x: 12,
      y: Math.min(75, 12 + offset),
      width: 76,
      height: 15,
      radius: 18,
    });
    setPhotoRects((prev) => [...prev, nextRect]);
    setActiveTarget({ kind: 'photo', index: photoRects.length });
  };

  const handleRemovePhotoFrame = (index: number) => {
    setPhotoRects((prev) => prev.filter((_, idx) => idx !== index));
    setActiveTarget({ kind: 'text' });
  };

  const handleAddTextRegion = () => {
    if (additionalTextRegions.length >= 5) return;
    const index = additionalTextRegions.length;
    const region: TemplateTextRegion = {
      id: `manual-region-${Date.now()}`,
      label: `بخش متنی ${index + 1}`,
      text: `متن بخش ${index + 1}`,
      x: 8,
      y: Math.max(5, 86 - index * 10),
      width: 84,
      height: 6,
      radius: 8,
      fontSize: 18,
      color: '#FFFFFF',
      bgColor: 'transparent',
      textAlign: 'center',
    };
    setAdditionalTextRegions((prev) => [...prev, region]);
    setActiveTarget({ kind: 'region', index });
  };

  const handleRemoveTextRegion = (index: number) => {
    setAdditionalTextRegions((prev) => prev.filter((_, i) => i !== index));
    setActiveTarget({ kind: 'text' });
  };

  const makeAnalysisImage = (dataUrl: string): Promise<string> => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      try {
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('امکان آماده‌سازی تصویر برای تحلیل وجود ندارد.');
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      } catch (err) {
        reject(err);
      }
    };
    image.onerror = () => reject(new Error('خواندن تصویر قالب برای تحلیل ناموفق بود.'));
    image.src = dataUrl;
  });

  const handleAnalyzeTemplate = async () => {
    if (!backgroundSrc) {
      setAnalysisError('ابتدا تصویر خام پوستر را بارگذاری کنید.');
      return;
    }
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const imageDataUrl = await makeAnalysisImage(backgroundSrc);
      const response = await fetch('/api/analyze-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl }),
      });
      const result = await response.json() as {
        error?: string;
        analysis?: {
          summary?: string;
          confidence?: number;
          textRect?: TemplateBoxRect;
          photoRects?: TemplateBoxRect[];
          additionalTextRegions?: TemplateTextRegion[];
          styleProfile?: Partial<CustomTemplateStyleProfile>;
          warnings?: string[];
        };
      };
      if (!response.ok || !result.analysis) {
        throw new Error(result.error || 'تحلیل قالب ناموفق بود.');
      }
      const analysis = result.analysis;
      if (analysis.textRect) setTextRect(clampBoxRect(analysis.textRect));
      if (Array.isArray(analysis.photoRects)) {
        setPhotoRects(analysis.photoRects.slice(0, 5).map((r) => clampBoxRect(r)));
      }
      if (Array.isArray(analysis.additionalTextRegions)) {
        setAdditionalTextRegions(analysis.additionalTextRegions.slice(0, 5).map((r, idx) => ({
          ...r,
          id: r.id || `ai-region-${idx + 1}`,
          label: r.label || `بخش متنی ${idx + 1}`,
          text: r.text || `متن بخش ${idx + 1}`,
          ...clampBoxRect(r),
        })));
      }
      if (analysis.styleProfile) setStyleProfile(analysis.styleProfile);
      setAnalysisSummary([analysis.summary, ...(analysis.warnings ?? [])].filter(Boolean).join(' · '));
      setAnalysisConfidence(typeof analysis.confidence === 'number' ? analysis.confidence : null);
      setShowTextBox(true);
      setActiveTarget({ kind: 'text' });
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'خطا در تحلیل قالب');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = () => {
    if (!backgroundSrc) {
      setError('لطفاً ابتدا تصویر قالب را از دستگاه خود انتخاب کنید.');
      return;
    }
    const cleanName = name.trim() || 'قالب سفارشی';
    onSave({
      id: editingTemplate?.id ?? `custom-${Date.now()}`,
      name: cleanName,
      backgroundSrc,
      naturalWidth,
      naturalHeight,
      textRect: clampBoxRect(textRect),
      photoRects: photoRects.map((r) => clampBoxRect(r)),
      showTextBox,
      additionalTextRegions: additionalTextRegions.map((r) => ({ ...r, ...clampBoxRect(r) })),
      styleProfile,
      analysisSummary,
      analysisConfidence: analysisConfidence ?? undefined,
    });
  };

  const activeRect = getActiveRect();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="افزودن یا ویرایش قالب پوستر"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-slate-900 truncate">
              {editingTemplate ? `تنظیم قالب · ${editingTemplate.name}` : 'افزودن قالب جدید پوستر'}
            </h2>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              تصویر قالب خود را آپلود کنید، جای کادر متن و عکس‌ها را روی آن مشخص کنید و مستقیماً در استودیو استفاده کنید.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره افزودن قالب"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Interactive Template Zone Mapper */}
          <div className="flex-1 bg-slate-900 p-4 flex flex-col items-center justify-center gap-3 min-h-[340px]">
            {backgroundSrc ? (
              <>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset('hero-top')}
                    className="h-7 rounded-md bg-slate-800 px-2.5 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    چیدمان ۱ عکس بزرگ
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('two-frame')}
                    className="h-7 rounded-md bg-slate-800 px-2.5 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    چیدمان ۲ کادر عکس
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('five-frame')}
                    className="h-7 rounded-md bg-slate-800 px-2.5 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    چیدمان ۵ کادر (آبی و طلایی)
                  </button>
                </div>

                <div
                  ref={stageRef}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ aspectRatio: `${naturalWidth} / ${naturalHeight}` }}
                  className="relative max-h-[56vh] max-w-full select-none overflow-hidden rounded-lg border border-slate-700 bg-slate-950 touch-none"
                >
                  <img
                    src={backgroundSrc}
                    alt="پیش‌نمایش قالب جدید"
                    className="pointer-events-none block h-full w-full object-fill"
                  />

                  {/* Text Box Zone */}
                  {showTextBox && (
                    <div
                      onPointerDown={(e) => startDrag({ kind: 'text' }, 'move', textRect, e)}
                      style={{
                        left: `${textRect.x}%`,
                        top: `${textRect.y}%`,
                        width: `${textRect.width}%`,
                        height: `${textRect.height}%`,
                      }}
                      className={`absolute cursor-move rounded-md border-2 transition-colors ${
                        activeTarget.kind === 'text'
                          ? 'border-amber-400 bg-amber-400/20'
                          : 'border-amber-300/75 bg-amber-400/10'
                      }`}
                    >
                      <span className="pointer-events-none absolute top-0.5 right-1 rounded bg-slate-900/85 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        ناحیه متن
                      </span>
                      <button
                        type="button"
                        aria-label="تغییر اندازه ناحیه متن"
                        onPointerDown={(e) => startDrag({ kind: 'text' }, 'resize', textRect, e)}
                        className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-sm border border-slate-900 bg-amber-400 cursor-nwse-resize"
                      />
                    </div>
                  )}

                  {/* Photo Frame Zones */}
                  {photoRects.map((rect, idx) => {
                    const isActive =
                      activeTarget.kind === 'photo' && activeTarget.index === idx;
                    return (
                      <div
                        key={`tpl-photo-${idx}`}
                        onPointerDown={(e) =>
                          startDrag({ kind: 'photo', index: idx }, 'move', rect, e)
                        }
                        style={{
                          left: `${rect.x}%`,
                          top: `${rect.y}%`,
                          width: `${rect.width}%`,
                          height: `${rect.height}%`,
                        }}
                        className={`absolute cursor-move rounded-md border-2 transition-colors ${
                          isActive
                            ? 'border-blue-400 bg-blue-500/25'
                            : 'border-blue-300/75 bg-blue-500/10'
                        }`}
                      >
                        <span className="pointer-events-none absolute top-0.5 right-1 rounded bg-blue-700 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          عکس {idx + 1}
                        </span>
                        <button
                          type="button"
                          aria-label={`تغییر اندازه کادر عکس ${idx + 1}`}
                          onPointerDown={(e) =>
                            startDrag({ kind: 'photo', index: idx }, 'resize', rect, e)
                          }
                          className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-sm border border-slate-900 bg-blue-400 cursor-nwse-resize"
                        />
                      </div>
                    );
                  })}

                  {/* AI / Additional text section zones */}
                  {additionalTextRegions.map((region, idx) => {
                    const isActive = activeTarget.kind === 'region' && activeTarget.index === idx;
                    return (
                      <div
                        key={region.id}
                        onPointerDown={(e) => startDrag({ kind: 'region', index: idx }, 'move', region, e)}
                        style={{ left: `${region.x}%`, top: `${region.y}%`, width: `${region.width}%`, height: `${region.height}%` }}
                        className={`absolute cursor-move rounded-md border-2 transition-colors ${isActive ? 'border-emerald-300 bg-emerald-400/25' : 'border-emerald-300/75 bg-emerald-400/10'}`}
                      >
                        <span className="pointer-events-none absolute top-0.5 right-1 rounded bg-emerald-700 px-1.5 py-0.5 text-[9px] font-bold text-white">{region.label}</span>
                        <button type="button" aria-label={`تغییر اندازه ${region.label}`} onPointerDown={(e) => startDrag({ kind: 'region', index: idx }, 'resize', region, e)} className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-sm border border-slate-900 bg-emerald-300 cursor-nwse-resize" />
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] text-slate-400 text-center">
                  کادرهای رنگی را بکشید تا دقیقاً روی بخش‌های سفید و رنگی قالب شما قرار بگیرند.
                </p>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-800/50 p-8 text-center max-w-md">
                <ImagePlus className="h-10 w-10 text-blue-400 mb-3" aria-hidden="true" />
                <p className="text-sm font-bold text-white mb-1">
                  تصویر قالب جدید را بارگذاری کنید
                </p>
                <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                  فایل PNG یا JPG قالب پوستر را انتخاب کنید تا بتوانید عنوان و عکس‌ها را روی آن بچینید.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-500"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>انتخاب فایل قالب از دستگاه</span>
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadTemplateImage}
              className="hidden"
            />
          </div>

          {/* Right Controls Sidebar */}
          <div className="w-full lg:w-[340px] shrink-0 border-t lg:border-t-0 lg:border-r border-slate-200 p-4 space-y-4 overflow-y-auto studio-scroll">
            <div>
              <label htmlFor="custom-tpl-name" className="block text-xs font-bold text-slate-800 mb-1">
                نام قالب
              </label>
              <input
                id="custom-tpl-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {backgroundSrc && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تعویض تصویر پس‌زمینه قالب</span>
              </button>
            )}

            {backgroundSrc && (
              <div className="rounded-xl border border-violet-200 bg-violet-50/80 p-3 space-y-2">
                <div className="flex items-center gap-2 text-xs font-black text-violet-950"><Sparkles className="h-4 w-4" /> تحلیل هوشمند قالب</div>
                <p className="text-[10px] leading-5 text-violet-900/80">جای عنوان، عکس‌ها، اطلاعات و رنگ و فونت پیشنهادی را از روی تصویر تشخیص می‌دهد. نتیجه همیشه قابل اصلاح است.</p>
                <button type="button" onClick={handleAnalyzeTemplate} disabled={isAnalyzing} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-violet-700 px-3 text-xs font-black text-white transition hover:bg-violet-800 disabled:cursor-wait disabled:opacity-60">
                  {isAnalyzing ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> در حال تحلیل تصویر...</> : <><Sparkles className="h-4 w-4" /> تشخیص خودکار بخش‌ها و تنظیمات</>}
                </button>
                {analysisConfidence !== null && <div className="flex items-center justify-between text-[10px] font-semibold text-violet-900"><span>میزان اطمینان تحلیل</span><span dir="ltr">{Math.round(analysisConfidence * 100)}%</span></div>}
                {analysisSummary && <p className="rounded-lg bg-white/80 px-2.5 py-2 text-[10px] leading-5 text-slate-700">{analysisSummary}</p>}
                {(styleProfile.titleColor || styleProfile.subtitleColor) && <div className="flex items-center gap-2 rounded-lg bg-white/80 px-2.5 py-2 text-[10px] text-slate-700"><span>پالت پیشنهادی</span>{styleProfile.titleColor && <span className="flex items-center gap-1"><i className="h-3.5 w-3.5 rounded-full border border-slate-300" style={{ backgroundColor: styleProfile.titleColor }} />تیتر</span>}{styleProfile.subtitleColor && <span className="flex items-center gap-1"><i className="h-3.5 w-3.5 rounded-full border border-slate-300" style={{ backgroundColor: styleProfile.subtitleColor }} />توضیحات</span>}<span className="mr-auto" dir="ltr">{styleProfile.titleFontSize ?? '—'} / {styleProfile.subtitleFontSize ?? '—'} px</span></div>}
                {analysisError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-[10px] leading-5 text-red-800">{analysisError}</p>}
              </div>
            )}

            <div className="border-t border-slate-200 pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">ناحیه متن و فونت</span>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showTextBox}
                    onChange={(e) => setShowTextBox(e.target.checked)}
                    className="accent-blue-700"
                  />
                  <span>نمایش متن روی قالب</span>
                </label>
              </div>
              {showTextBox && (
                <button
                  type="button"
                  aria-pressed={activeTarget.kind === 'text'}
                  onClick={() => setActiveTarget({ kind: 'text' })}
                  className={`flex h-9 w-full items-center justify-between rounded-lg border px-3 text-xs font-semibold ${
                    activeTarget.kind === 'text'
                      ? 'border-amber-500 bg-amber-50 text-amber-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>تنظیم کادر متن عنوان و توضیحات</span>
                  <span dir="ltr" className="font-mono-code text-[10px]">
                    {Math.round(textRect.width)}%×{Math.round(textRect.height)}%
                  </span>
                </button>
              )}
            </div>

            {/* Photo Frames List */}
            <div className="border-t border-slate-200 pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  کادرهای عکس ({photoRects.length} از ۵)
                </span>
                <button
                  type="button"
                  disabled={photoRects.length >= 5}
                  onClick={handleAddPhotoFrame}
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-slate-900 px-2 text-[10px] font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>افزودن کادر</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {photoRects.map((rect, idx) => {
                  const isActive =
                    activeTarget.kind === 'photo' && activeTarget.index === idx;
                  return (
                    <div
                      key={`list-photo-${idx}`}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                        isActive ? 'border-blue-600 bg-blue-50/70' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveTarget({ kind: 'photo', index: idx })}
                        className="flex-1 text-right text-xs font-semibold text-slate-800"
                      >
                        کادر عکس {idx + 1}{' '}
                        <span dir="ltr" className="font-mono-code text-[10px] text-slate-500 mr-1">
                          ({Math.round(rect.width)}%×{Math.round(rect.height)}%)
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف کادر عکس ${idx + 1}`}
                        onClick={() => handleRemovePhotoFrame(idx)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Secondary Editable Text Regions */}
            <div className="border-t border-slate-200 pt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">بخش‌های متنی مستقل ({additionalTextRegions.length}/۵)</span>
                <button type="button" onClick={handleAddTextRegion} disabled={additionalTextRegions.length >= 5} className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 text-[10px] font-bold text-emerald-800 disabled:opacity-40"><Plus className="h-3 w-3" /> افزودن بخش</button>
              </div>
              {additionalTextRegions.length > 0 ? additionalTextRegions.map((region, idx) => (
                <div key={region.id} className={`flex items-center gap-1 rounded-lg border p-2 ${activeTarget.kind === 'region' && activeTarget.index === idx ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                  <button type="button" onClick={() => setActiveTarget({ kind: 'region', index: idx })} className="flex-1 truncate text-right text-[11px] font-semibold text-slate-800">{region.label}</button>
                  <button type="button" onClick={() => handleRemoveTextRegion(idx)} aria-label={`حذف ${region.label}`} className="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              )) : <p className="text-[10px] leading-5 text-slate-500">ناحیه‌های متنی ثانویه مثل تاریخ، مکان، مدرس و راه ارتباطی از اینجا اضافه می‌شوند.</p>}
            </div>

            {/* Active Zone Radius Slider */}
            {activeRect && activeTarget.kind !== 'text' && (
              <div className="border-t border-slate-200 pt-3">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="tpl-box-radius" className="font-semibold text-slate-700">
                    گردی گوشه‌های بخش انتخاب‌شده
                  </label>
                  <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                    {activeRect.radius}px
                  </span>
                </div>
                <input
                  id="tpl-box-radius"
                  type="range"
                  min={0}
                  max={50}
                  step={2}
                  value={activeRect.radius}
                  onChange={(e) => updateActiveRect({ radius: Number(e.target.value) })}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>
            )}

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                {error}
              </p>
            )}

            <div className="border-t border-slate-200 pt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleSubmit}
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{editingTemplate ? 'ذخیره تغییرات قالب' : 'افزودن و فعال‌سازی قالب'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
