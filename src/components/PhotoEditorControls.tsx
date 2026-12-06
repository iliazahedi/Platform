import { useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeftRight,
  CopyCheck,
  Eye,
  ImagePlus,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  clampPhotoAdjustments,
  DEFAULT_PHOTO_ADJUSTMENTS,
  MAX_PHOTO_ZOOM,
  MIN_PHOTO_ZOOM,
  type LabPhoto,
  type PhotoAdjustments,
  type PosterPhotoSlot,
} from '../utils/posterConfig';

const ZOOM_PRESETS = [0.6, 0.8, 1, 1.3, 1.6];

interface PhotoEditorControlsProps {
  labPhotos: LabPhoto[];
  photoSlots: PosterPhotoSlot[];
  activeSlotCount?: number;
  selectedSlotIndex: number;
  onSelectSlot: (index: number) => void;
  onUpdateSlot: (index: number, patch: Partial<PosterPhotoSlot>) => void;
  onSwapSlots: (indexA: number, indexB: number) => void;
  onApplyAdjustmentsToAll: (sourceIndex: number) => void;
  onClearSlotPhoto: (index: number) => void;
  onAddLibraryPhotos: (items: Array<{ dataUrl: string; title: string }>) => void;
  onReplaceLibraryPhoto: (photoId: string, dataUrl: string) => void;
  onDeleteLibraryPhoto: (photoId: string) => void;
  onClearAllPhotos: () => void;
  onRestoreDefaultPhotos: () => void;
  onInspectPhoto: (src: string) => void;
  onOpenSourceEditor: (slotIndex: number) => void;
  onRevertSlotSource: (slotIndex: number) => void;
}

function readFilesAsDataUrls(files: FileList): Promise<Array<{ dataUrl: string; title: string }>> {
  const list = Array.from(files);
  return Promise.all(
    list.map(
      (file, idx) =>
        new Promise<{ dataUrl: string; title: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              const cleanTitle =
                file.name.replace(/\.[^.]+$/, '').trim() || `عکس جدید ${idx + 1}`;
              resolve({ dataUrl: reader.result, title: cleanTitle });
            } else {
              reject(new Error('Failed to read file'));
            }
          };
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        }),
    ),
  );
}

export function PhotoEditorControls({
  labPhotos,
  photoSlots,
  activeSlotCount = 5,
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
  onInspectPhoto,
  onOpenSourceEditor,
  onRevertSlotSource,
}: PhotoEditorControlsProps) {
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);
  const libraryAddInputRef = useRef<HTMLInputElement | null>(null);
  const libraryReplaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingPhotoId, setReplacingPhotoId] = useState<string | null>(null);

  const activeSlot = photoSlots[selectedSlotIndex] ?? photoSlots[0];
  const adj = activeSlot.adjustments;
  const hasSlotPhoto = Boolean(activeSlot.src && activeSlot.src.trim().length > 0);
  const hasAnySlotPhoto = photoSlots.some((s) => Boolean(s.src && s.src.trim().length > 0));

  const updateAdj = (patch: Partial<PhotoAdjustments>) => {
    onUpdateSlot(selectedSlotIndex, {
      adjustments: clampPhotoAdjustments({ ...adj, ...patch }),
    });
  };

  const handleSlotFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSlot(selectedSlotIndex, {
          src: reader.result,
          originalSrc: reader.result,
          adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddLibraryFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    try {
      const items = await readFilesAsDataUrls(e.target.files);
      if (items.length > 0) {
        onAddLibraryPhotos(items);
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleReplaceLibraryFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingPhotoId;
    e.target.value = '';
    setReplacingPhotoId(null);
    if (!file || !targetId) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onReplaceLibraryPhoto(targetId, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const hasModifiedSource = Boolean(
    hasSlotPhoto && activeSlot.originalSrc && activeSlot.src !== activeSlot.originalSrc,
  );

  return (
    <div className="space-y-4">
      {/* Frame Slots Selector */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-800">
            انتخاب کادر عکس در قالب ({Math.min(activeSlotCount, photoSlots.length)} کادر فعال)
          </span>
          <span className="text-[11px] font-semibold text-blue-700">{activeSlot.label}</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {photoSlots.map((slot, idx) => {
            const active = idx === selectedSlotIndex;
            const slotHasPhoto = Boolean(slot.src && slot.src.trim().length > 0);
            const isUnusedInTemplate = idx >= activeSlotCount;
            return (
              <button
                key={slot.id}
                type="button"
                aria-pressed={active}
                aria-label={slot.label}
                onClick={() => onSelectSlot(idx)}
                className={`group relative flex flex-col overflow-hidden rounded-lg border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'border-blue-600 ring-2 ring-blue-600/25'
                    : isUnusedInTemplate
                      ? 'border-slate-200 opacity-50 hover:opacity-80'
                      : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 flex items-center justify-center">
                  {slotHasPhoto ? (
                    <img
                      src={slot.src}
                      alt={slot.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  )}
                  {slotHasPhoto && Math.round(slot.adjustments.zoom * 100) !== 100 && (
                    <span
                      dir="ltr"
                      className="absolute bottom-0.5 right-0.5 rounded bg-slate-900/80 px-1 text-[9px] font-mono-code font-bold text-white tabular-nums"
                    >
                      {Math.round(slot.adjustments.zoom * 100)}%
                    </span>
                  )}
                </div>
                <span
                  className={`py-1 text-center text-[10px] font-bold ${
                    active ? 'bg-blue-700 text-white' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  کادر {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upload, Edit Original, Clear Slot */}
      <div className="border-t border-slate-200 pt-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800">عکس {activeSlot.label}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {hasSlotPhoto && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenSourceEditor(selectedSlotIndex)}
                  aria-label={`ویرایش عکس اصلی ${activeSlot.label}`}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-700 px-2.5 text-[11px] font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ویرایش عکس اصلی</span>
                </button>
                {hasModifiedSource && (
                  <button
                    type="button"
                    onClick={() => onRevertSlotSource(selectedSlotIndex)}
                    aria-label="بازگشت به عکس اولیه"
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>نسخه اولیه</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onInspectPhoto(activeSlot.src)}
                  aria-label="بزرگنمایی عکس فعلی"
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مشاهده</span>
                </button>
                <button
                  type="button"
                  onClick={() => onClearSlotPhoto(selectedSlotIndex)}
                  aria-label={`پاک کردن عکس ${activeSlot.label}`}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 text-[11px] font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>پاک کردن</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => slotFileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-slate-900 px-2.5 text-[11px] font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{hasSlotPhoto ? 'جایگزینی از فایل' : 'آپلود عکس جدید'}</span>
            </button>
            <input
              ref={slotFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleSlotFileUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Library Photos Management */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-bold text-slate-800">
              مجموعه عکس‌ها ({labPhotos.length})
            </span>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => libraryAddInputRef.current?.click()}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-blue-700 px-2 text-[10px] font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>افزودن عکس جدید</span>
              </button>
              {(labPhotos.length > 0 || hasAnySlotPhoto) && (
                <button
                  type="button"
                  onClick={onClearAllPhotos}
                  aria-label="پاک کردن همه عکس‌های اصلی"
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-red-200 bg-white px-2 text-[10px] font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>پاک کردن همه</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRestoreDefaultPhotos}
                aria-label="بازگردانی عکس‌های اولیه"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>عکس‌های اولیه</span>
              </button>
            </div>
            <input
              ref={libraryAddInputRef}
              type="file"
              accept="image/*"
              multiple
              aria-label="انتخاب فایل‌های عکس جدید برای مجموعه"
              onChange={handleAddLibraryFiles}
              className="hidden"
            />
            <input
              ref={libraryReplaceInputRef}
              type="file"
              accept="image/*"
              aria-label="انتخاب عکس جایگزین"
              onChange={handleReplaceLibraryFile}
              className="hidden"
            />
          </div>

          {labPhotos.length > 0 ? (
            <div className="grid grid-cols-5 gap-1.5">
              {labPhotos.map((photo) => {
                const isCurrent = activeSlot.src === photo.src;
                return (
                  <div
                    key={photo.id}
                    className={`flex flex-col overflow-hidden rounded-md border bg-white transition-all ${
                      isCurrent
                        ? 'border-blue-600 ring-2 ring-blue-600/25'
                        : 'border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`قرار دادن ${photo.title} در ${activeSlot.label}`}
                      aria-pressed={isCurrent}
                      onClick={() =>
                        onUpdateSlot(selectedSlotIndex, {
                          src: photo.src,
                          originalSrc: photo.originalSrc || photo.src,
                          adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
                        })
                      }
                      className="aspect-square w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <img
                        src={photo.src}
                        alt={photo.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <div className="grid grid-cols-2 border-t border-slate-100 bg-slate-50">
                      <button
                        type="button"
                        aria-label={`جایگزینی ${photo.title} با عکس جدید`}
                        title="جایگزینی با عکس جدید"
                        onClick={() => {
                          setReplacingPhotoId(photo.id);
                          libraryReplaceInputRef.current?.click();
                        }}
                        className="flex h-6 items-center justify-center text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف ${photo.title} از مجموعه`}
                        title="حذف عکس"
                        onClick={() => onDeleteLibraryPhoto(photo.id)}
                        className="flex h-6 items-center justify-center border-r border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-slate-300 bg-white px-3 py-4 text-center space-y-2">
              <p className="text-[11px] font-medium text-slate-600">
                همه عکس‌های اولیه پاک شده‌اند. می‌توانید عکس‌های جدید خود را اضافه کنید.
              </p>
              <button
                type="button"
                onClick={() => libraryAddInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-3 text-[11px] font-semibold text-white hover:bg-blue-800"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>آپلود عکس‌های جدید</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Adjustments: Zoom, Pan, Brightness, Contrast, Saturation, Rotate, Swap & Batch Sync */}
      {hasSlotPhoto && (
        <div className="border-t border-slate-200 pt-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-xs font-bold text-slate-800">تنظیمات برش و نور عکس</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateAdj({ rotation: (adj.rotation + 90) % 360 })}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>چرخش ۹۰°</span>
            </button>
            <button
              type="button"
              onClick={() => onApplyAdjustmentsToAll(selectedSlotIndex)}
              title="اعمال تنظیمات نور، کنتراست و اشباع روی همه کادرها"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0"
            >
              <CopyCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>همسان‌سازی نور همه</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSlot(selectedSlotIndex, {
                  adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
                })
              }
              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>بازنشانی</span>
            </button>
          </div>
        </div>

        {/* Context-aware photo looks */}
        <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-black text-violet-950">پیشنهادهای آماده برای {activeSlot.label}</span>
            <span className="text-[9px] font-bold text-violet-700">تنظیم مستقل همین عکس</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => updateAdj({ brightness: 105, contrast: 108, saturate: 108 })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">طبیعی و متعادل</button>
            <button type="button" onClick={() => updateAdj({ brightness: 100, contrast: 128, saturate: 118 })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">شارپ و پرکنتراست</button>
            <button type="button" onClick={() => updateAdj({ brightness: 112, contrast: 92, saturate: 90 })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">روشن و نرم</button>
            <button type="button" onClick={() => updateAdj({ brightness: 102, contrast: 112, saturate: 0 })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">سیاه‌وسفید</button>
          </div>
          <p className="mt-2 text-[9px] leading-4 text-violet-800/80">این پیشنهادها فقط روی عکس انتخاب‌شده اعمال می‌شوند؛ برای هماهنگ‌سازی بقیه عکس‌ها از گزینه «اعمال روی همه کادرها» استفاده کن.</p>
        </div>

        {/* Quick Frame Swap */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
            <ArrowLeftRight className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
            <span>تعویض جای کادر {selectedSlotIndex + 1} با:</span>
          </span>
          <div className="flex items-center gap-1">
            {photoSlots.map((slot, idx) => {
              if (idx === selectedSlotIndex) return null;
              return (
                <button
                  key={slot.id}
                  type="button"
                  aria-label={`تعویض کادر ${selectedSlotIndex + 1} با کادر ${idx + 1}`}
                  onClick={() => onSwapSlots(selectedSlotIndex, idx)}
                  className="h-6 rounded border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-700 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-800"
                >
                  کادر {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Size (Shrink & Enlarge: 40% - 250%) */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <label htmlFor="photo-zoom" className="font-bold text-slate-800">
              اندازه عکس (کوچک / بزرگ)
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateAdj({ zoom: Number((adj.zoom - 0.1).toFixed(2)) })}
                disabled={adj.zoom <= MIN_PHOTO_ZOOM}
                aria-label="کوچک‌تر کردن عکس"
                className="inline-flex h-6 items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
                <span>کوچک‌تر</span>
              </button>
              <span
                dir="ltr"
                className="min-w-[42px] text-center font-mono-code text-[11px] font-bold text-blue-700 tabular-nums"
              >
                {Math.round(adj.zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => updateAdj({ zoom: Number((adj.zoom + 0.1).toFixed(2)) })}
                disabled={adj.zoom >= MAX_PHOTO_ZOOM}
                aria-label="بزرگ‌تر کردن عکس"
                className="inline-flex h-6 items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>بزرگ‌تر</span>
              </button>
            </div>
          </div>

          <input
            id="photo-zoom"
            type="range"
            min={MIN_PHOTO_ZOOM}
            max={MAX_PHOTO_ZOOM}
            step={0.05}
            value={adj.zoom}
            onChange={(e) => updateAdj({ zoom: Number(e.target.value) })}
            className="w-full accent-blue-700 cursor-pointer"
          />

          <div className="grid grid-cols-5 gap-1">
            {ZOOM_PRESETS.map((preset) => {
              const isPresetActive = Math.abs(adj.zoom - preset) < 0.03;
              return (
                <button
                  key={preset}
                  type="button"
                  dir="ltr"
                  aria-pressed={isPresetActive}
                  onClick={() => updateAdj({ zoom: preset })}
                  className={`h-6 rounded border font-mono-code text-[10px] font-bold tabular-nums transition-colors ${
                    isPresetActive
                      ? 'border-blue-600 bg-blue-700 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {Math.round(preset * 100)}%
                </button>
              );
            })}
          </div>
        </div>

        {/* Pan X & Y */}
        <div className="grid grid-cols-2 gap-5">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <label htmlFor="photo-pan-x" className="font-semibold text-slate-700">
                جابجایی افقی
              </label>
              <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                {adj.panX}%
              </span>
            </div>
            <input
              id="photo-pan-x"
              type="range"
              min={-50}
              max={50}
              step={2}
              value={adj.panX}
              onChange={(e) => updateAdj({ panX: Number(e.target.value) })}
              className="w-full accent-blue-700 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <label htmlFor="photo-pan-y" className="font-semibold text-slate-700">
                جابجایی عمودی
              </label>
              <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                {adj.panY}%
              </span>
            </div>
            <input
              id="photo-pan-y"
              type="range"
              min={-50}
              max={50}
              step={2}
              value={adj.panY}
              onChange={(e) => updateAdj({ panY: Number(e.target.value) })}
              className="w-full accent-blue-700 cursor-pointer"
            />
          </div>
        </div>

        {/* Brightness & Contrast */}
        <div className="grid grid-cols-2 gap-5">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <label htmlFor="photo-brightness" className="font-semibold text-slate-700">
                روشنایی
              </label>
              <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                {adj.brightness}%
              </span>
            </div>
            <input
              id="photo-brightness"
              type="range"
              min={60}
              max={150}
              step={5}
              value={adj.brightness}
              onChange={(e) => updateAdj({ brightness: Number(e.target.value) })}
              className="w-full accent-blue-700 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <label htmlFor="photo-contrast" className="font-semibold text-slate-700">
                کنتراست
              </label>
              <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                {adj.contrast}%
              </span>
            </div>
            <input
              id="photo-contrast"
              type="range"
              min={60}
              max={150}
              step={5}
              value={adj.contrast}
              onChange={(e) => updateAdj({ contrast: Number(e.target.value) })}
              className="w-full accent-blue-700 cursor-pointer"
            />
          </div>
        </div>

        {/* Saturation */}
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <label htmlFor="photo-saturate" className="font-semibold text-slate-700">
              اشباع رنگ
            </label>
            <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
              {adj.saturate}%
            </span>
          </div>
          <input
            id="photo-saturate"
            type="range"
            min={0}
            max={170}
            step={5}
            value={adj.saturate}
            onChange={(e) => updateAdj({ saturate: Number(e.target.value) })}
            className="w-full accent-blue-700 cursor-pointer"
          />
        </div>
      </div>
      )}
    </div>
  );
}
