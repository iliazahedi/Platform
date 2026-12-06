import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Check,
  Crop,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Paintbrush,
  RotateCcw,
  RotateCw,
  Undo2,
  X,
} from 'lucide-react';
import {
  bakeEditedPhotoDataUrl,
  clampCropRect,
  computeAspectCropRect,
  DEFAULT_CROP_RECT,
  DEFAULT_SOURCE_EDIT_STATE,
  PHOTO_FILTER_PRESETS,
  renderTransformedPhotoCanvas,
  type CropRect,
  type PhotoSourceEditState,
} from '../utils/photoEditor';

type EditorToolMode = 'crop' | 'blur';
type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

interface PhotoSourceEditorModalProps {
  isOpen: boolean;
  src: string | null;
  originalSrc?: string;
  title: string;
  isLibraryPhoto: boolean;
  onClose: () => void;
  onApply: (editedDataUrl: string, replaceGlobalSource: boolean) => void;
  onRevertToOriginal?: () => void;
}

const CROP_PRESETS: Array<{ id: string; label: string; aspect: number | null }> = [
  { id: 'full', label: 'کل عکس', aspect: null },
  { id: 'wide', label: 'کادر عریض (۳:۱)', aspect: 3 },
  { id: '16-9', label: '۱۶:۹', aspect: 16 / 9 },
  { id: '4-3', label: '۴:۳', aspect: 4 / 3 },
  { id: '1-1', label: '۱:۱', aspect: 1 },
];

export function PhotoSourceEditorModal({
  isOpen,
  src,
  originalSrc,
  title,
  isLibraryPhoto,
  onClose,
  onApply,
  onRevertToOriginal,
}: PhotoSourceEditorModalProps) {
  const [editState, setEditState] = useState<PhotoSourceEditState>(() => ({
    ...DEFAULT_SOURCE_EDIT_STATE,
    crop: { ...DEFAULT_CROP_RECT },
    blurStrokes: [],
  }));
  const [toolMode, setToolMode] = useState<EditorToolMode>('crop');
  const [brushRadius, setBrushRadius] = useState<number>(0.045);
  const [replaceGlobal, setReplaceGlobal] = useState<boolean>(isLibraryPhoto);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });
  const [isSaving, setIsSaving] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);
  const isBrushingRef = useRef(false);

  useEffect(() => {
    if (!isOpen || !src) return;
    setEditState({
      ...DEFAULT_SOURCE_EDIT_STATE,
      crop: { ...DEFAULT_CROP_RECT },
      blurStrokes: [],
    });
    setToolMode('crop');
    setReplaceGlobal(isLibraryPhoto);

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setLoadedImg(img);
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [isOpen, src, isLibraryPhoto]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!loadedImg || !previewCanvasRef.current) return;
    const rendered = renderTransformedPhotoCanvas(loadedImg, editState, 1000);
    const canvas = previewCanvasRef.current;
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    setCanvasDims({ width: rendered.width, height: rendered.height });

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, rendered.width, rendered.height);
      ctx.drawImage(rendered, 0, 0);
    }
  }, [loadedImg, editState]);

  if (!isOpen || !src) return null;

  const hasOriginalBackup = Boolean(originalSrc && originalSrc !== src);

  const getNormalizedPoint = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 0.5, y: 0.5 };
    }
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (toolMode !== 'blur') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isBrushingRef.current = true;
    const pt = getNormalizedPoint(e);
    setEditState((prev) => ({
      ...prev,
      blurStrokes: [...prev.blurStrokes, { points: [pt], radius: brushRadius }],
    }));
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (toolMode === 'blur' && isBrushingRef.current) {
      const pt = getNormalizedPoint(e);
      setEditState((prev) => {
        if (prev.blurStrokes.length === 0) return prev;
        const next = [...prev.blurStrokes];
        const last = next[next.length - 1];
        next[next.length - 1] = {
          ...last,
          points: [...last.points, pt],
        };
        return { ...prev, blurStrokes: next };
      });
      return;
    }

    if (toolMode === 'crop' && dragStateRef.current) {
      const { handle, startX, startY, startCrop } = dragStateRef.current;
      if (!handle) return;
      const pt = getNormalizedPoint(e);
      const dx = pt.x - startX;
      const dy = pt.y - startY;

      if (handle === 'move') {
        const nextX = Math.min(1 - startCrop.width, Math.max(0, startCrop.x + dx));
        const nextY = Math.min(1 - startCrop.height, Math.max(0, startCrop.y + dy));
        setEditState((prev) => ({
          ...prev,
          crop: { ...startCrop, x: nextX, y: nextY },
        }));
        return;
      }

      let x = startCrop.x;
      let y = startCrop.y;
      let width = startCrop.width;
      let height = startCrop.height;
      const minSize = 0.15;

      if (handle.includes('w')) {
        const rightEdge = startCrop.x + startCrop.width;
        x = Math.min(rightEdge - minSize, Math.max(0, startCrop.x + dx));
        width = rightEdge - x;
      }
      if (handle.includes('e')) {
        width = Math.min(1 - startCrop.x, Math.max(minSize, startCrop.width + dx));
      }
      if (handle.includes('n')) {
        const bottomEdge = startCrop.y + startCrop.height;
        y = Math.min(bottomEdge - minSize, Math.max(0, startCrop.y + dy));
        height = bottomEdge - y;
      }
      if (handle.includes('s')) {
        height = Math.min(1 - startCrop.y, Math.max(minSize, startCrop.height + dy));
      }

      setEditState((prev) => ({
        ...prev,
        crop: clampCropRect({ x, y, width, height }, minSize),
      }));
    }
  };

  const handleStagePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isBrushingRef.current) {
      isBrushingRef.current = false;
    }
    if (dragStateRef.current) {
      dragStateRef.current = null;
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const startCropDrag = (handle: DragHandle, e: ReactPointerEvent<HTMLElement>) => {
    e.stopPropagation();
    stageRef.current?.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    dragStateRef.current = {
      handle,
      startX: pt.x,
      startY: pt.y,
      startCrop: { ...editState.crop },
    };
  };

  const handleSaveAndApply = async () => {
    setIsSaving(true);
    try {
      const bakedDataUrl = await bakeEditedPhotoDataUrl(src, editState, 1600);
      onApply(bakedDataUrl, replaceGlobal);
    } finally {
      setIsSaving(false);
    }
  };

  const crop = editState.crop;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ویرایشگر عکس اصلی — ${title}`}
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
              ویرایشگر عکس اصلی · {title}
            </h2>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              تغییرات برش، نور، رنگ و قلم محو مستقیماً روی تصویر اعمال و روی پوستر جایگزین می‌شوند.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hasOriginalBackup && onRevertToOriginal && (
              <button
                type="button"
                onClick={onRevertToOriginal}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>بازگشت به عکس اولیه</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن ویرایشگر عکس اصلی"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Interactive Canvas Workspace */}
          <div className="flex-1 bg-slate-900 p-3 sm:p-5 flex flex-col items-center justify-between gap-3 min-h-[320px]">
            {/* Tool Mode & Crop Ratio Strip */}
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="ابزار ویرایش روی تصویر"
                className="flex items-center gap-1 rounded-lg bg-slate-800 p-1"
              >
                <button
                  type="button"
                  aria-pressed={toolMode === 'crop'}
                  onClick={() => setToolMode('crop')}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
                    toolMode === 'crop'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>برش کادر</span>
                </button>
                <button
                  type="button"
                  aria-pressed={toolMode === 'blur'}
                  onClick={() => setToolMode('blur')}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
                    toolMode === 'blur'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>قلم محو کردن</span>
                </button>
              </div>

              {toolMode === 'crop' ? (
                <div className="flex flex-wrap items-center gap-1">
                  {CROP_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setEditState((prev) => ({
                          ...prev,
                          crop: computeAspectCropRect(
                            preset.aspect,
                            canvasDims.width / canvasDims.height,
                          ),
                        }))
                      }
                      className="h-7 rounded-md border border-slate-700 bg-slate-800 px-2 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-300">ضخامت قلم:</span>
                  {[
                    { label: 'کوچک', val: 0.025 },
                    { label: 'متوسط', val: 0.045 },
                    { label: 'بزرگ', val: 0.075 },
                  ].map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      aria-pressed={brushRadius === b.val}
                      onClick={() => setBrushRadius(b.val)}
                      className={`h-7 rounded-md px-2 text-[10px] font-semibold ${
                        brushRadius === b.val
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={editState.blurStrokes.length === 0}
                    onClick={() =>
                      setEditState((prev) => ({
                        ...prev,
                        blurStrokes: prev.blurStrokes.slice(0, -1),
                      }))
                    }
                    aria-label="بازگشت آخرین قلم محو"
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-slate-800 px-2 text-[10px] text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    <Undo2 className="h-3 w-3" aria-hidden="true" />
                    <span>بازگشت</span>
                  </button>
                  <button
                    type="button"
                    disabled={editState.blurStrokes.length === 0}
                    onClick={() => setEditState((prev) => ({ ...prev, blurStrokes: [] }))}
                    aria-label="پاک کردن تمام قلم‌های محو"
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-slate-800 px-2 text-[10px] text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    <Eraser className="h-3 w-3" aria-hidden="true" />
                    <span>پاک</span>
                  </button>
                </div>
              )}
            </div>

            {/* Canvas + Interactive Crop/Brush Stage */}
            <div className="flex-1 w-full flex items-center justify-center overflow-hidden">
              <div
                ref={stageRef}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
                style={{ aspectRatio: `${canvasDims.width} / ${canvasDims.height}` }}
                className={`relative max-h-[54vh] max-w-full select-none overflow-hidden rounded-lg border border-slate-700 bg-black touch-none ${
                  toolMode === 'blur' ? 'cursor-crosshair' : ''
                }`}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="block h-full w-full pointer-events-none"
                />

                {toolMode === 'crop' && (
                  <>
                    {/* Dimmed outside overlays */}
                    <div
                      className="pointer-events-none absolute top-0 left-0 right-0 bg-black/55"
                      style={{ height: `${crop.y * 100}%` }}
                    />
                    <div
                      className="pointer-events-none absolute bottom-0 left-0 right-0 bg-black/55"
                      style={{ height: `${(1 - crop.y - crop.height) * 100}%` }}
                    />
                    <div
                      className="pointer-events-none absolute left-0 bg-black/55"
                      style={{
                        top: `${crop.y * 100}%`,
                        height: `${crop.height * 100}%`,
                        width: `${crop.x * 100}%`,
                      }}
                    />
                    <div
                      className="pointer-events-none absolute right-0 bg-black/55"
                      style={{
                        top: `${crop.y * 100}%`,
                        height: `${crop.height * 100}%`,
                        width: `${(1 - crop.x - crop.width) * 100}%`,
                      }}
                    />

                    {/* Active Crop Box */}
                    <div
                      onPointerDown={(e) => startCropDrag('move', e)}
                      style={{
                        left: `${crop.x * 100}%`,
                        top: `${crop.y * 100}%`,
                        width: `${crop.width * 100}%`,
                        height: `${crop.height * 100}%`,
                      }}
                      className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(15,23,42,0.5)] cursor-move"
                    >
                      {/* Rule of thirds lines */}
                      <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/30" />
                      <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/30" />
                      <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/30" />
                      <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/30" />

                      {/* 4 Corner Resize Handles */}
                      <button
                        type="button"
                        aria-label="تغییر اندازه برش از گوشه بالا چپ"
                        onPointerDown={(e) => startCropDrag('nw', e)}
                        className="absolute -top-2 -left-2 h-4 w-4 rounded-sm border border-slate-900 bg-white shadow cursor-nwse-resize"
                      />
                      <button
                        type="button"
                        aria-label="تغییر اندازه برش از گوشه بالا راست"
                        onPointerDown={(e) => startCropDrag('ne', e)}
                        className="absolute -top-2 -right-2 h-4 w-4 rounded-sm border border-slate-900 bg-white shadow cursor-nesw-resize"
                      />
                      <button
                        type="button"
                        aria-label="تغییر اندازه برش از گوشه پایین چپ"
                        onPointerDown={(e) => startCropDrag('sw', e)}
                        className="absolute -bottom-2 -left-2 h-4 w-4 rounded-sm border border-slate-900 bg-white shadow cursor-nesw-resize"
                      />
                      <button
                        type="button"
                        aria-label="تغییر اندازه برش از گوشه پایین راست"
                        onPointerDown={(e) => startCropDrag('se', e)}
                        className="absolute -bottom-2 -right-2 h-4 w-4 rounded-sm border border-slate-900 bg-white shadow cursor-nwse-resize"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-400 text-center">
              {toolMode === 'crop'
                ? 'برای برش عکس، گوشه‌های کادر سفید را بکشید یا یک نسبت آماده انتخاب کنید.'
                : 'روی بخش‌هایی از عکس که می‌خواهید تار (محو) شوند بکشید.'}
            </p>
          </div>

          {/* Right Controls Sidebar */}
          <div className="w-full lg:w-[340px] shrink-0 border-t lg:border-t-0 lg:border-r border-slate-200 p-4 space-y-4 overflow-y-auto studio-scroll">
            {/* Orientation */}
            <div>
              <span className="block text-xs font-bold text-slate-800 mb-2">چرخش و قرینه‌سازی</span>
              <div className="grid grid-cols-3 gap-1.5 mb-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setEditState((prev) => ({
                      ...prev,
                      rotation: ((prev.rotation + 90 + 180) % 360) - 180,
                    }))
                  }
                  className="flex h-9 items-center justify-center gap-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>چرخش ۹۰°</span>
                </button>
                <button
                  type="button"
                  aria-pressed={editState.flipH}
                  onClick={() => setEditState((prev) => ({ ...prev, flipH: !prev.flipH }))}
                  className={`flex h-9 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold ${
                    editState.flipH
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>قرینه افقی</span>
                </button>
                <button
                  type="button"
                  aria-pressed={editState.flipV}
                  onClick={() => setEditState((prev) => ({ ...prev, flipV: !prev.flipV }))}
                  className={`flex h-9 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold ${
                    editState.flipV
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>قرینه عمودی</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="source-straighten" className="font-semibold text-slate-700">
                  تنظیم زاویه (تراز)
                </label>
                <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                  {editState.rotation}°
                </span>
              </div>
              <input
                id="source-straighten"
                type="range"
                min={-45}
                max={45}
                step={1}
                value={Math.max(-45, Math.min(45, editState.rotation))}
                onChange={(e) =>
                  setEditState((prev) => ({ ...prev, rotation: Number(e.target.value) }))
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            {/* Filter Presets */}
            <div className="border-t border-slate-200 pt-3">
              <span className="block text-xs font-bold text-slate-800 mb-2">فیلترهای آماده رنگ</span>
              <div className="grid grid-cols-3 gap-1.5">
                {PHOTO_FILTER_PRESETS.map((preset) => {
                  const active = editState.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setEditState((prev) => ({
                          ...prev,
                          preset: preset.id,
                          brightness: preset.brightness,
                          contrast: preset.contrast,
                          saturate: preset.saturate,
                          warmth: preset.warmth,
                        }))
                      }
                      className={`h-8 rounded-md border px-2 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-700 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fine Color Adjustments */}
            <div className="border-t border-slate-200 pt-3 space-y-2.5">
              <span className="block text-xs font-bold text-slate-800">اصلاح نور و رنگ</span>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="src-brightness" className="font-semibold text-slate-700">
                      روشنایی
                    </label>
                    <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                      {editState.brightness}%
                    </span>
                  </div>
                  <input
                    id="src-brightness"
                    type="range"
                    min={60}
                    max={150}
                    step={2}
                    value={editState.brightness}
                    onChange={(e) =>
                      setEditState((prev) => ({
                        ...prev,
                        preset: 'none',
                        brightness: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="src-contrast" className="font-semibold text-slate-700">
                      کنتراست
                    </label>
                    <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                      {editState.contrast}%
                    </span>
                  </div>
                  <input
                    id="src-contrast"
                    type="range"
                    min={60}
                    max={150}
                    step={2}
                    value={editState.contrast}
                    onChange={(e) =>
                      setEditState((prev) => ({
                        ...prev,
                        preset: 'none',
                        contrast: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="src-saturate" className="font-semibold text-slate-700">
                      اشباع رنگ
                    </label>
                    <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                      {editState.saturate}%
                    </span>
                  </div>
                  <input
                    id="src-saturate"
                    type="range"
                    min={0}
                    max={170}
                    step={5}
                    value={editState.saturate}
                    onChange={(e) =>
                      setEditState((prev) => ({
                        ...prev,
                        preset: 'none',
                        saturate: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="src-warmth" className="font-semibold text-slate-700">
                      گرمای رنگ
                    </label>
                    <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                      {editState.warmth}
                    </span>
                  </div>
                  <input
                    id="src-warmth"
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={editState.warmth}
                    onChange={(e) =>
                      setEditState((prev) => ({
                        ...prev,
                        preset: 'none',
                        warmth: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Apply Scope Toggle & Actions */}
            <div className="border-t border-slate-200 pt-3 space-y-3">
              {isLibraryPhoto && (
                <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceGlobal}
                    onChange={(e) => setReplaceGlobal(e.target.checked)}
                    className="mt-0.5 accent-blue-700"
                  />
                  <span>جایگزینی عکس اصلی در کل استودیو و تمام کادرهای دارای این تصویر</span>
                </label>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveAndApply}
                  className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{isSaving ? 'در حال ذخیره...' : 'ذخیره و اعمال روی پوستر'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditState({
                      ...DEFAULT_SOURCE_EDIT_STATE,
                      crop: { ...DEFAULT_CROP_RECT },
                      blurStrokes: [],
                    })
                  }
                  aria-label="بازنشانی تنظیمات ویرایشگر"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  بازنشانی
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
