import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Code2, ImagePlus, Lightbulb, Minus, Pencil, Plus, Trophy } from 'lucide-react';
import {
  ACCENT_PALETTES,
  buildCssFilter,
  buildCssTransform,
  clampClassicTripleSettings,
  clampOverlay,
  clampPhotoAdjustments,
  clampTextSettings,
  clampUniversitySettings,
  CLASSIC_TRIPLE_PHOTO_RECTS,
  CLASSIC_TRIPLE_TEMPLATE_SRC,
  formatTopicList,
  getPosterFontCss,
  getTextShadowCss,
  MAX_PHOTO_ZOOM,
  MIN_PHOTO_ZOOM,
  UNIVERSITY_COLLAGE_RECTS,
  type CustomPosterTemplate,
  type PhotoAdjustments,
  type PosterData,
  type PosterOverlay,
} from '../utils/posterConfig';
import { generateQrDataUrl } from '../utils/qrHelper';

export const CORPORATE_TEMPLATE_SRC =
  '/assets/aistudio/Corporate_Blue_Gold_Poster_Template_6ce4c2e8.png';

interface PosterCanvasProps {
  data: PosterData;
  customTemplate?: CustomPosterTemplate;
  selectedSlotIndex: number;
  selectedOverlayId?: string | null;
  showGuides?: boolean;
  canvasZoom?: number;
  onSelectSlot: (index: number) => void;
  onSelectTextSection?: () => void;
  onChangeSlotZoom?: (index: number, nextZoom: number) => void;
  onPanSlot?: (index: number, panX: number, panY: number) => void;
  onEditSlotSource?: (index: number) => void;
  onSelectOverlay?: (id: string | null) => void;
  onUpdateOverlay?: (id: string, patch: Partial<PosterOverlay>) => void;
  onInspectPhoto: (src: string) => void;
}

function QrOverlayImage({
  value,
  color,
  bgColor,
  alt,
}: {
  value: string;
  color: string;
  bgColor: string;
  alt: string;
}) {
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    generateQrDataUrl(value, color, bgColor)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, color, bgColor]);

  if (!qrUrl) {
    return <div className="aspect-square w-full bg-slate-200 rounded" />;
  }
  return <img src={qrUrl} alt={alt} className="block aspect-square w-full object-contain" />;
}

function PosterPhoto({
  src,
  alt,
  className,
  adjustments,
  onClick,
}: {
  src: string;
  alt: string;
  className: string;
  adjustments?: PhotoAdjustments;
  onClick?: () => void;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 ${className}`}
      >
        <Code2 className="h-8 w-8 mb-2 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium px-3 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onClick={onClick}
      style={
        adjustments
          ? {
              filter: buildCssFilter(adjustments),
              transform: buildCssTransform(adjustments),
            }
          : undefined
      }
      className={className}
    />
  );
}

const CORPORATE_BOX_RECTS: Array<{
  top: string;
  left: string;
  width: string;
  height: string;
  radius: string;
}> = [
  // Box 1: Top white frame
  { top: '2.1%', left: '19.1%', width: '61.8%', height: '15.8%', radius: '22px' },
  // Box 3: White frame 1 below navy banner
  { top: '35.1%', left: '9.8%', width: '80.4%', height: '12.1%', radius: '16px' },
  // Box 4: White frame 2
  { top: '50.2%', left: '9.8%', width: '80.4%', height: '10.9%', radius: '16px' },
  // Box 5: White frame 3
  { top: '64.3%', left: '9.8%', width: '80.4%', height: '9.5%', radius: '16px' },
  // Box 6: White frame 4 (safely above bottom curved gold wave)
  { top: '76.6%', left: '9.8%', width: '80.4%', height: '7.8%', radius: '14px' },
];

export function PosterCanvas({
  data,
  customTemplate,
  selectedSlotIndex,
  selectedOverlayId,
  showGuides = false,
  canvasZoom = 1,
  onSelectSlot,
  onSelectTextSection,
  onChangeSlotZoom,
  onPanSlot,
  onEditSlotSource,
  onSelectOverlay,
  onUpdateOverlay,
  onInspectPhoto,
}: PosterCanvasProps) {
  const articleRef = useRef<HTMLElement | null>(null);
  const panDragRef = useRef<{
    slotIndex: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    frameW: number;
    frameH: number;
    moved: boolean;
  } | null>(null);
  const overlayDragRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    startWidth: number;
  } | null>(null);

  const ts = clampTextSettings(data.textSettings);
  const titleFontCss = getPosterFontCss(ts.titleFontFamily);
  const subtitleFontCss = getPosterFontCss(ts.subtitleFontFamily);
  const shadowCss = getTextShadowCss(ts.textShadow);
  const toCqw = (pxIn1023: number) => `${((pxIn1023 * 100) / 1023).toFixed(4)}cqw`;

  const handleOverlayPointerDown = (
    ov: PosterOverlay,
    mode: 'move' | 'resize',
    e: ReactPointerEvent<HTMLElement>,
  ) => {
    if (!onUpdateOverlay) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    onSelectOverlay?.(ov.id);
    overlayDragRef.current = {
      id: ov.id,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: ov.x,
      startY: ov.y,
      startWidth: ov.width,
    };
  };

  const handleOverlayPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = overlayDragRef.current;
    const canvasEl = articleRef.current;
    if (!drag || !canvasEl || !onUpdateOverlay) return;
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;

    if (drag.mode === 'move') {
      onUpdateOverlay(drag.id, {
        x: Math.max(0, Math.min(100 - drag.startWidth, drag.startX + dxPct)),
        y: Math.max(0, Math.min(94, drag.startY + dyPct)),
      });
    } else {
      onUpdateOverlay(drag.id, {
        width: Math.max(10, Math.min(88, drag.startWidth + dxPct)),
      });
    }
  };

  const handleOverlayPointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    overlayDragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const renderAlignmentGuides = () =>
    showGuides ? (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
        <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-amber-400/80" />
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-amber-400/80" />
        <div className="absolute inset-[4%] rounded border border-dashed border-cyan-300/65" />
      </div>
    ) : null;

  const renderOverlays = () => {
    const overlays = (data.overlays ?? []).filter(
      (overlay) => !overlay.sourceTemplateId || overlay.sourceTemplateId === customTemplate?.id,
    );
    if (overlays.length === 0) return null;

    return (
      <div className="pointer-events-none absolute inset-0 z-25">
        {overlays.map((raw) => {
          const ov = clampOverlay(raw);
          const isSelected = selectedOverlayId === ov.id;
          return (
            <div
              key={ov.id}
              data-overlay-id={ov.id}
              onPointerDown={(e) => handleOverlayPointerDown(ov, 'move', e)}
              onPointerMove={handleOverlayPointerMove}
              onPointerUp={handleOverlayPointerUp}
              onPointerCancel={handleOverlayPointerUp}
              onClick={(e) => {
                e.stopPropagation();
                onSelectOverlay?.(ov.id);
              }}
              style={{
                left: `${ov.x}%`,
                top: `${ov.y}%`,
                width: `${ov.width}%`,
                opacity: ov.opacity / 100,
                transform: `rotate(${ov.rotation}deg)`,
              }}
              className={`pointer-events-auto absolute cursor-move touch-none transition-shadow ${
                isSelected ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-900/40' : ''
              }`}
            >
              {ov.type === 'text' && (
                <div
                  style={{
                    fontFamily: getPosterFontCss(ov.fontFamily ?? 'vazirmatn'),
                    fontSize: toCqw(ov.fontSize ?? 22),
                    fontWeight: ov.fontWeight ?? 700,
                    textAlign: ov.textAlign ?? 'center',
                    lineHeight: ov.lineHeight ?? 1.35,
                    color: ov.color || '#FFFFFF',
                    backgroundColor: ov.bgColor === 'transparent' ? 'transparent' : ov.bgColor,
                    border:
                      ov.borderColor && ov.borderColor !== 'transparent'
                        ? `1.5px solid ${ov.borderColor}`
                        : 'none',
                    borderRadius: toCqw(ov.radius ?? 14),
                    padding: `${toCqw(ov.padding ?? 10)} ${toCqw((ov.padding ?? 10) * 1.4)}`,
                    textShadow: ov.shadow === false ? 'none' : '0 2px 8px rgba(0,0,0,.25)',
                  }}
                  className="break-words shadow-sm"
                >
                  {ov.text}
                </div>
              )}

              {ov.type === 'qr' && (
                <div
                  style={{
                    backgroundColor: ov.qrBgColor || '#FFFFFF',
                    borderRadius: toCqw(14),
                    padding: '7%',
                  }}
                  className="shadow-md"
                >
                  <QrOverlayImage
                    value={ov.qrValue || 'https://icpc.global'}
                    color={ov.qrColor || '#0F172A'}
                    bgColor={ov.qrBgColor || '#FFFFFF'}
                    alt={ov.qrLabel || 'QR Code'}
                  />
                  {ov.qrLabel && (
                    <p
                      style={{
                        color: ov.qrColor || '#0F172A',
                        fontSize: toCqw(14),
                        marginTop: toCqw(4),
                      }}
                      className="text-center font-bold leading-tight truncate"
                    >
                      {ov.qrLabel}
                    </p>
                  )}
                </div>
              )}

              {ov.type === 'logo' && ov.imageSrc && (
                <img
                  src={ov.imageSrc}
                  alt={ov.label || 'لوگو'}
                  className="pointer-events-none block w-full h-auto object-contain"
                />
              )}

              {isSelected && onUpdateOverlay && (
                <button
                  type="button"
                  aria-label="تغییر اندازه لایه"
                  onPointerDown={(e) => handleOverlayPointerDown(ov, 'resize', e)}
                  className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-sm border border-slate-900 bg-amber-400 cursor-nwse-resize"
                />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (data.template === 'classic-triple-frames' && !customTemplate) {
    const ct = clampClassicTripleSettings(data.classicTripleTemplate);
    const headerSlot = data.photoSlots[3];
    const isHeaderSlotSelected = selectedSlotIndex === 3;
    const hasHeaderPhoto = Boolean(headerSlot?.src && headerSlot.src.trim().length > 0);

    const alignClass =
      ts.textAlign === 'right'
        ? 'items-start text-right'
        : ts.textAlign === 'left'
          ? 'items-end text-left'
          : 'items-center text-center';

    return (
      <article
        ref={articleRef}
        data-testid="poster-canvas"
        data-template={data.template}
        data-accent={data.accent}
        aria-label="پیش‌نمایش پوستر ۳ کادره طلایی و سرمه‌ای"
        style={{
          containerType: 'inline-size',
          aspectRatio: '2048 / 3072',
          maxWidth: `${Math.round(460 * canvasZoom)}px`,
        }}
        className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-[#EEF3FE] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)] select-none"
      >
        {/* Base 2048x3072 Triple-Frame Template */}
        <img
          src={CLASSIC_TRIPLE_TEMPLATE_SRC}
          alt="قالب پوستر ۳ کادره طلایی و سرمه‌ای"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
        />

        {/* 1. Top Header / Logo / Slot 4 Box */}
        <div
          className="group absolute z-10 overflow-hidden bg-[#EEF3FE]"
          style={{
            left: '17.25%',
            top: '1.3%',
            width: '65.5%',
            height: '17.85%',
            borderTopLeftRadius: toCqw(94),
            borderTopRightRadius: toCqw(94),
            borderBottomLeftRadius: toCqw(32),
            borderBottomRightRadius: toCqw(32),
          }}
        >
          {ct.headerMode === 'photo' && headerSlot ? (
            <>
              <button
                type="button"
                onPointerDown={(e) => {
                  if (!isHeaderSlotSelected || !hasHeaderPhoto || !onPanSlot) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  panDragRef.current = {
                    slotIndex: 3,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startPanX: headerSlot.adjustments.panX,
                    startPanY: headerSlot.adjustments.panY,
                    frameW: Math.max(40, r.width),
                    frameH: Math.max(40, r.height),
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  const drag = panDragRef.current;
                  if (!drag || drag.slotIndex !== 3 || !onPanSlot) return;
                  const dx = e.clientX - drag.startClientX;
                  const dy = e.clientY - drag.startClientY;
                  if (!drag.moved && Math.hypot(dx, dy) > 4) {
                    drag.moved = true;
                  }
                  if (drag.moved) {
                    const nextAdj = clampPhotoAdjustments({
                      ...headerSlot.adjustments,
                      panX: Math.round(drag.startPanX + (dx / drag.frameW) * 100),
                      panY: Math.round(drag.startPanY + (dy / drag.frameH) * 100),
                    });
                    onPanSlot(3, nextAdj.panX, nextAdj.panY);
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onClick={() => {
                  if (panDragRef.current?.moved) {
                    panDragRef.current = null;
                    return;
                  }
                  panDragRef.current = null;
                  onSelectSlot(3);
                }}
                aria-label="انتخاب و ویرایش عکس کادر ۴ (سربرگ)"
                aria-pressed={isHeaderSlotSelected}
                className={`h-full w-full overflow-hidden transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  hasHeaderPhoto
                    ? isHeaderSlotSelected && onPanSlot
                      ? 'cursor-grab active:cursor-grabbing'
                      : ''
                    : 'flex items-center justify-center bg-[#EEF3FE]'
                } ${
                  isHeaderSlotSelected
                    ? 'ring-2 ring-inset ring-blue-500'
                    : 'hover:ring-2 hover:ring-inset hover:ring-blue-400/70'
                }`}
              >
                {hasHeaderPhoto ? (
                  <PosterPhoto
                    src={headerSlot.src}
                    alt="عکس کادر سربرگ"
                    adjustments={headerSlot.adjustments}
                    className="h-full w-full object-cover transition-transform duration-150 pointer-events-none"
                  />
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 px-2">
                    <ImagePlus className="h-4 w-4 text-blue-600" aria-hidden="true" />
                    <span>جای عکس ۴ (سربرگ)</span>
                  </span>
                )}
              </button>

              {isHeaderSlotSelected && hasHeaderPhoto && (onChangeSlotZoom || onEditSlotSource) && (
                <div
                  dir="ltr"
                  className="absolute top-1.5 left-1.5 z-20 flex h-6 items-center gap-0.5 rounded-md bg-slate-900/85 px-1 text-white shadow-sm backdrop-blur-sm"
                >
                  {onChangeSlotZoom && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(3, Number((headerSlot.adjustments.zoom - 0.1).toFixed(2)))
                        }
                        disabled={headerSlot.adjustments.zoom <= MIN_PHOTO_ZOOM}
                        aria-label="کوچک کردن عکس سربرگ"
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeSlotZoom(3, 1)}
                        aria-label="بازنشانی اندازه عکس سربرگ"
                        className="px-1 font-mono-code text-[10px] font-bold tabular-nums hover:text-amber-300"
                      >
                        {Math.round(headerSlot.adjustments.zoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(3, Number((headerSlot.adjustments.zoom + 0.1).toFixed(2)))
                        }
                        disabled={headerSlot.adjustments.zoom >= MAX_PHOTO_ZOOM}
                        aria-label="بزرگ کردن عکس سربرگ"
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  {onEditSlotSource && (
                    <button
                      type="button"
                      onClick={() => onEditSlotSource(3)}
                      aria-label="ویرایش عکس اصلی سربرگ"
                      className="ml-0.5 border-l border-white/20 pl-1 flex h-4.5 items-center justify-center rounded hover:text-amber-300"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onSelectTextSection}
              aria-label="ویرایش کادر لوگو و سربرگ بالای پوستر"
              className="flex h-full w-full flex-col items-center justify-center px-[4%] py-[2%] text-center transition-colors hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
            >
              {ct.headerMode === 'logo' &&
                (ct.headerLogoSrc ? (
                  <img
                    src={ct.headerLogoSrc}
                    alt="لوگوی سربرگ"
                    className="max-h-[84%] max-w-[88%] object-contain"
                  />
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-400/70 px-3 py-1.5 font-semibold text-slate-600"
                    style={{ fontSize: toCqw(22), fontFamily: titleFontCss }}
                  >
                    <ImagePlus className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    <span>آپلود لوگو از پنل ویرایش</span>
                  </span>
                ))}

              {ct.headerMode === 'text' && (
                <div className="flex h-full w-full flex-col items-center justify-center gap-[3%]">
                  {ct.headerLogoSrc && (
                    <img
                      src={ct.headerLogoSrc}
                      alt="لوگوی سربرگ"
                      className="max-h-[34%] max-w-[44%] object-contain shrink-0"
                    />
                  )}
                  {ct.headerBadgeText && (
                    <span
                      className="rounded-full bg-[#06235F]/10 px-[3%] py-[0.6%] font-bold tracking-tight"
                      style={{
                        fontFamily: subtitleFontCss,
                        fontSize: toCqw(ct.headerLogoSrc ? 18 : 21),
                        color: ct.headerTextColor,
                      }}
                    >
                      {ct.headerBadgeText}
                    </span>
                  )}
                  {ct.headerTitle && (
                    <p
                      className="w-full font-black leading-[1.2] tracking-tight"
                      style={{
                        fontFamily: titleFontCss,
                        fontSize: toCqw(ct.headerLogoSrc ? 31 : 38),
                        color: ct.headerTextColor,
                        textWrap: 'balance',
                      }}
                    >
                      {ct.headerTitle}
                    </p>
                  )}
                  {ct.headerSubtitle && (
                    <p
                      className="w-full font-medium leading-[1.35] opacity-85"
                      style={{
                        fontFamily: subtitleFontCss,
                        fontSize: toCqw(ct.headerLogoSrc ? 18 : 21),
                        color: ct.headerTextColor,
                        textWrap: 'balance',
                      }}
                    >
                      {ct.headerSubtitle}
                    </p>
                  )}
                </div>
              )}
            </button>
          )}
        </div>

        {/* 2. Middle Navy Plaque: Mask Baked Title/Subtitle (+ Optional Gold Lines Mask) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-xl bg-[#06235F]"
          style={{ left: '22%', top: '20.6%', width: '56%', height: '11.2%' }}
        />
        {!ct.showGoldSideLines && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-10 bg-[#06235F]"
              style={{ left: '8%', top: '25.2%', width: '14%', height: '2.4%' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-10 bg-[#06235F]"
              style={{ left: '78%', top: '25.2%', width: '14%', height: '2.4%' }}
            />
          </>
        )}

        <button
          type="button"
          onClick={onSelectTextSection}
          aria-label="ویرایش عنوان و زیرعنوان بخش سرمه‌ای"
          style={{ left: '20.8%', top: '20.5%', width: '58.4%', height: '11.3%' }}
          className={`absolute z-20 flex flex-col justify-center overflow-hidden rounded-lg px-2 transition-shadow hover:ring-1 hover:ring-amber-300/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${alignClass}`}
        >
          <div
            className={`w-full flex flex-col ${alignClass}`}
            style={{ transform: `translateY(${toCqw(ts.verticalOffset)})` }}
          >
            <h1
              className="w-full leading-[1.2] tracking-tight"
              style={{
                fontFamily: titleFontCss,
                fontSize: toCqw(ts.titleFontSize),
                fontWeight: ts.titleWeight,
                color: ts.titleColor,
                textShadow: shadowCss,
                textWrap: 'balance',
              }}
            >
              {ct.bannerTitle}
            </h1>
            {ct.showBannerSubtitle && ct.bannerSubtitle && (
              <p
                className="w-full"
                style={{
                  fontFamily: subtitleFontCss,
                  fontSize: toCqw(ts.subtitleFontSize),
                  fontWeight: ts.subtitleWeight,
                  color: ts.subtitleColor,
                  lineHeight: ts.lineHeight,
                  marginTop: toCqw(ts.titleSubtitleGap),
                  textShadow: shadowCss,
                  textWrap: 'balance',
                }}
              >
                {ct.bannerSubtitle}
              </p>
            )}
          </div>
        </button>

        {/* 3. Three Main Photo Slots */}
        {CLASSIC_TRIPLE_PHOTO_RECTS.map((rect, idx) => {
          const slot = data.photoSlots[idx];
          if (!slot) return null;
          const isSelected = selectedSlotIndex === idx;
          const zoomPercent = Math.round(slot.adjustments.zoom * 100);
          const hasPhoto = Boolean(slot.src && slot.src.trim().length > 0);

          return (
            <div
              key={slot.id}
              className="group absolute z-10"
              style={{
                left: `${rect.left}%`,
                top: `${rect.top}%`,
                width: `${rect.width}%`,
                height: `${rect.height}%`,
              }}
            >
              <button
                type="button"
                onPointerDown={(e) => {
                  if (!isSelected || !hasPhoto || !onPanSlot) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  panDragRef.current = {
                    slotIndex: idx,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startPanX: slot.adjustments.panX,
                    startPanY: slot.adjustments.panY,
                    frameW: Math.max(40, r.width),
                    frameH: Math.max(40, r.height),
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  const drag = panDragRef.current;
                  if (!drag || drag.slotIndex !== idx || !onPanSlot) return;
                  const dx = e.clientX - drag.startClientX;
                  const dy = e.clientY - drag.startClientY;
                  if (!drag.moved && Math.hypot(dx, dy) > 4) {
                    drag.moved = true;
                  }
                  if (drag.moved) {
                    const nextAdj = clampPhotoAdjustments({
                      ...slot.adjustments,
                      panX: Math.round(drag.startPanX + (dx / drag.frameW) * 100),
                      panY: Math.round(drag.startPanY + (dy / drag.frameH) * 100),
                    });
                    onPanSlot(idx, nextAdj.panX, nextAdj.panY);
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onClick={() => {
                  if (panDragRef.current?.moved) {
                    panDragRef.current = null;
                    return;
                  }
                  panDragRef.current = null;
                  onSelectSlot(idx);
                }}
                aria-label={`انتخاب و ویرایش عکس ${rect.label}`}
                aria-pressed={isSelected}
                style={{ borderRadius: toCqw(rect.radius * 2.1) }}
                className={`h-full w-full overflow-hidden transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  hasPhoto
                    ? isSelected && onPanSlot
                      ? 'bg-[#EEF3FE] cursor-grab active:cursor-grabbing'
                      : 'bg-[#EEF3FE]'
                    : 'bg-[#EEF3FE] flex items-center justify-center'
                } ${
                  isSelected
                    ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-white'
                    : 'hover:ring-2 hover:ring-blue-400/70'
                }`}
              >
                {hasPhoto ? (
                  <PosterPhoto
                    src={slot.src}
                    alt={slot.label}
                    adjustments={slot.adjustments}
                    className="h-full w-full object-cover transition-transform duration-150 pointer-events-none"
                  />
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 px-2">
                    <ImagePlus className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    <span>{rect.label} · افزودن عکس</span>
                  </span>
                )}
              </button>

              {isSelected && hasPhoto && (onChangeSlotZoom || onEditSlotSource) && (
                <div
                  dir="ltr"
                  className="absolute top-1.5 left-1.5 z-20 flex h-6 items-center gap-0.5 rounded-md bg-slate-900/85 px-1 text-white shadow-sm backdrop-blur-sm"
                >
                  {onChangeSlotZoom && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(idx, Number((slot.adjustments.zoom - 0.1).toFixed(2)))
                        }
                        disabled={slot.adjustments.zoom <= MIN_PHOTO_ZOOM}
                        aria-label={`کوچک کردن عکس ${slot.label}`}
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeSlotZoom(idx, 1)}
                        aria-label={`بازنشانی اندازه عکس ${slot.label}`}
                        className="px-1 font-mono-code text-[10px] font-bold tabular-nums hover:text-amber-300"
                      >
                        {zoomPercent}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(idx, Number((slot.adjustments.zoom + 0.1).toFixed(2)))
                        }
                        disabled={slot.adjustments.zoom >= MAX_PHOTO_ZOOM}
                        aria-label={`بزرگ کردن عکس ${slot.label}`}
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  {onEditSlotSource && (
                    <button
                      type="button"
                      onClick={() => onEditSlotSource(idx)}
                      aria-label={`ویرایش عکس اصلی ${slot.label}`}
                      className="ml-0.5 border-l border-white/20 pl-1 flex h-4.5 items-center justify-center rounded hover:text-amber-300"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* 4. Bottom Navy Footer Curved Mask + Interactive Footer Text */}
        <svg
          aria-hidden="true"
          viewBox="0 0 300 30"
          preserveAspectRatio="none"
          className="pointer-events-none absolute z-10"
          style={{ left: '35%', top: '95.22%', width: '30%', height: '2.92%' }}
        >
          <path d="M0,0 L300,0 L300,17 Q150,41 0,17 Z" fill="#06235F" />
        </svg>

        <button
          type="button"
          onClick={onSelectTextSection}
          aria-label="ویرایش متن پایانی یا اطلاعات تماس"
          style={{ left: '24%', top: '95.25%', width: '52%', height: '2.9%' }}
          className="absolute z-20 flex items-center justify-center rounded px-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {ct.showFooterText && ct.footerText && (
            <span
              className="w-full truncate font-bold leading-none"
              style={{
                fontFamily: subtitleFontCss,
                fontSize: toCqw(22),
                color: ct.footerTextColor,
              }}
            >
              {ct.footerText}
            </span>
          )}
        </button>

        {renderOverlays()}
        {renderAlignmentGuides()}
      </article>
    );
  }

  if (data.template === 'university-icpc' && !customTemplate) {
    const ut = clampUniversitySettings(data.universityTemplate);
    const to960Cqw = (pxIn960: number) => `${((pxIn960 * 100) / 960).toFixed(4)}cqw`;
    const dividerPctW = `${((ut.dividerWidth / 1920) * 100).toFixed(3)}%`;
    const dividerPctH = `${((ut.dividerWidth / 2560) * 100).toFixed(3)}%`;

    return (
      <article
        ref={articleRef}
        data-testid="poster-canvas"
        data-template={data.template}
        data-accent={data.accent}
        aria-label="پیش‌نمایش پوستر کلاس رفع اشکال ICPC"
        style={{
          containerType: 'inline-size',
          aspectRatio: '3 / 4',
          maxWidth: `${Math.round(480 * canvasZoom)}px`,
          backgroundColor: ut.dividerColor,
        }}
        className="relative w-full overflow-hidden rounded-xl border border-slate-200 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)] select-none"
      >
        {/* 5 Asymmetric Mosaic Photo Frames */}
        {UNIVERSITY_COLLAGE_RECTS.map((rect, idx) => {
          const slot = data.photoSlots[idx];
          if (!slot) return null;
          const isSelected = selectedSlotIndex === idx;
          const zoomPercent = Math.round(slot.adjustments.zoom * 100);
          const hasPhoto = Boolean(slot.src && slot.src.trim().length > 0);

          return (
            <div
              key={slot.id}
              className="group absolute"
              style={{
                left: `${rect.left}%`,
                top: `${rect.top}%`,
                width: `${rect.width}%`,
                height: `${rect.height}%`,
              }}
            >
              <button
                type="button"
                onPointerDown={(e) => {
                  if (!isSelected || !hasPhoto || !onPanSlot) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  panDragRef.current = {
                    slotIndex: idx,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startPanX: slot.adjustments.panX,
                    startPanY: slot.adjustments.panY,
                    frameW: Math.max(40, r.width),
                    frameH: Math.max(40, r.height),
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  const drag = panDragRef.current;
                  if (!drag || drag.slotIndex !== idx || !onPanSlot) return;
                  const dx = e.clientX - drag.startClientX;
                  const dy = e.clientY - drag.startClientY;
                  if (!drag.moved && Math.hypot(dx, dy) > 4) {
                    drag.moved = true;
                  }
                  if (drag.moved) {
                    const nextPanX = Math.max(-50, Math.min(50, drag.startPanX + (dx / drag.frameW) * 100));
                    const nextPanY = Math.max(-50, Math.min(50, drag.startPanY + (dy / drag.frameH) * 100));
                    onPanSlot(idx, Number(nextPanX.toFixed(1)), Number(nextPanY.toFixed(1)));
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onClick={() => {
                  if (panDragRef.current?.moved) {
                    panDragRef.current = null;
                    return;
                  }
                  panDragRef.current = null;
                  onSelectSlot(idx);
                }}
                aria-label={`انتخاب و ویرایش عکس ${slot.label}`}
                aria-pressed={isSelected}
                className={`h-full w-full overflow-hidden transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  hasPhoto
                    ? isSelected && onPanSlot
                      ? 'bg-[#DDE5F2] cursor-grab active:cursor-grabbing'
                      : 'bg-[#DDE5F2]'
                    : 'bg-[#DDE5F2] flex items-center justify-center'
                } ${
                  isSelected
                    ? 'ring-2 ring-inset ring-blue-500'
                    : 'hover:ring-2 hover:ring-inset hover:ring-blue-400/70'
                }`}
              >
                {hasPhoto ? (
                  <PosterPhoto
                    src={slot.src}
                    alt={slot.label}
                    adjustments={slot.adjustments}
                    className="h-full w-full object-cover transition-transform duration-150 pointer-events-none"
                  />
                ) : (
                  <span className="inline-flex flex-col items-center gap-1 text-[11px] font-bold text-slate-600 px-2">
                    <ImagePlus className="h-5 w-5 text-slate-500" aria-hidden="true" />
                    <span>{rect.label}</span>
                  </span>
                )}
              </button>

              {isSelected && hasPhoto && (onChangeSlotZoom || onEditSlotSource) && (
                <div
                  dir="ltr"
                  style={{
                    top: idx === 0 || idx === 1 ? '14%' : idx === 3 ? '12%' : '6%',
                  }}
                  className="absolute left-2 z-20 flex h-6 items-center gap-0.5 rounded-md bg-slate-900/85 px-1 text-white shadow-sm backdrop-blur-sm"
                >
                  {onChangeSlotZoom && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(idx, Number((slot.adjustments.zoom - 0.1).toFixed(2)))
                        }
                        disabled={slot.adjustments.zoom <= MIN_PHOTO_ZOOM}
                        aria-label={`کوچک کردن عکس ${slot.label}`}
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeSlotZoom(idx, 1)}
                        aria-label={`بازنشانی اندازه عکس ${slot.label}`}
                        className="px-1 font-mono-code text-[10px] font-bold tabular-nums hover:text-amber-300"
                      >
                        {zoomPercent}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(idx, Number((slot.adjustments.zoom + 0.1).toFixed(2)))
                        }
                        disabled={slot.adjustments.zoom >= MAX_PHOTO_ZOOM}
                        aria-label={`بزرگ کردن عکس ${slot.label}`}
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  {onEditSlotSource && (
                    <button
                      type="button"
                      onClick={() => onEditSlotSource(idx)}
                      aria-label={`ویرایش عکس اصلی ${slot.label}`}
                      className="ml-0.5 border-l border-white/20 pl-1 flex h-4.5 items-center justify-center rounded hover:text-amber-300"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Mosaic Dividers & Left Plaque Spacer Notch */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0"
          style={{
            top: '35.1%',
            width: '55.3%',
            height: '11.4%',
            backgroundColor: ut.dividerColor,
          }}
        />
        {ut.dividerWidth > 0 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div
              className="absolute"
              style={{
                left: '56.45%',
                top: '8.4%',
                height: '26.7%',
                width: dividerPctW,
                transform: 'translateX(-50%)',
                backgroundColor: ut.dividerColor,
              }}
            />
            <div
              className="absolute left-0 w-full"
              style={{
                top: '35.1%',
                height: dividerPctH,
                transform: 'translateY(-50%)',
                backgroundColor: ut.dividerColor,
              }}
            />
            <div
              className="absolute"
              style={{
                left: '55.3%',
                top: '35.1%',
                height: '49.1%',
                width: dividerPctW,
                transform: 'translateX(-50%)',
                backgroundColor: ut.dividerColor,
              }}
            />
            <div
              className="absolute"
              style={{
                left: '55.3%',
                top: '67.5%',
                width: '44.7%',
                height: dividerPctH,
                transform: 'translateY(-50%)',
                backgroundColor: ut.dividerColor,
              }}
            />
          </div>
        )}

        {/* Top & Bottom Curved SVG Artwork */}
        <svg
          aria-hidden="true"
          viewBox="0 0 960 1280"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full z-10"
        >
          <defs>
            <clipPath id="univ-footer-clip">
              <path d="M0,1074 Q480,1034 960,1063 L960,1280 L0,1280 Z" />
            </clipPath>
          </defs>

          {/* Top Header Wave */}
          <path d="M0,115 Q480,145 960,113" fill="none" stroke={ut.dividerColor} strokeWidth="5" />
          <path d="M0,0 L960,0 L960,109 Q480,141 0,111 Z" fill={ut.navyColor} />
          <path d="M0,111 Q480,141 960,109" fill="none" stroke={ut.goldColor} strokeWidth="5" />

          {/* Bottom Footer Wave & Diagonal Blue Stripes */}
          <path d="M0,1069 Q480,1029 960,1058" fill="none" stroke={ut.dividerColor} strokeWidth="5" />
          <g clipPath="url(#univ-footer-clip)">
            <rect x="0" y="1030" width="960" height="250" fill={ut.navyColor} />
            <polygon
              points="562,1048 584,1048 504,1280 482,1280"
              fill={
                ut.navyColor === '#0B1F4D' || ut.navyColor === '#172554' || ut.navyColor === '#0F172A'
                  ? '#1D4ED8'
                  : '#FFFFFF'
              }
              opacity={
                ut.navyColor === '#0B1F4D' || ut.navyColor === '#172554' || ut.navyColor === '#0F172A'
                  ? 0.65
                  : 0.12
              }
            />
            <polygon
              points="596,1048 618,1048 538,1280 516,1280"
              fill={
                ut.navyColor === '#0B1F4D' || ut.navyColor === '#172554' || ut.navyColor === '#0F172A'
                  ? '#1D4ED8'
                  : '#FFFFFF'
              }
              opacity={
                ut.navyColor === '#0B1F4D' || ut.navyColor === '#172554' || ut.navyColor === '#0F172A'
                  ? 0.65
                  : 0.12
              }
            />
          </g>
          <path d="M0,1074 Q480,1034 960,1063" fill="none" stroke={ut.goldColor} strokeWidth="5" />
        </svg>

        {/* Top Header Interactive Layer */}
        <button
          type="button"
          onClick={onSelectTextSection}
          aria-label="ویرایش بخش بالای پوستر دانشگاهی"
          className="absolute inset-x-0 top-0 z-20 h-[9.5%] w-full text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {/* Top-Left Dashed University Logo Slot */}
          {ut.showUniversityLogoBox && (
            <div
              className="absolute flex items-center justify-center overflow-hidden rounded"
              style={{
                left: '5.3%',
                top: '18%',
                width: '8.9%',
                height: '62%',
                border: ut.universityLogoSrc ? 'none' : '1px dashed rgba(226, 232, 240, 0.55)',
              }}
            >
              {ut.universityLogoSrc ? (
                <img
                  src={ut.universityLogoSrc}
                  alt={ut.universityLogoLabel || 'لوگوی دانشگاه'}
                  className="h-full w-full object-contain p-0.5"
                />
              ) : (
                <span
                  style={{ fontSize: to960Cqw(12), fontFamily: titleFontCss }}
                  className="text-center font-medium leading-tight text-slate-200/80 px-1"
                >
                  {ut.universityLogoLabel}
                </span>
              )}
            </div>
          )}

          {/* Top-Center University & Faculty Titles */}
          <div
            className="absolute inset-x-[17%] top-[12%] bottom-[16%] flex flex-col items-center justify-center text-center"
            style={{ fontFamily: titleFontCss }}
          >
            <p
              className="font-bold text-white leading-snug truncate max-w-full"
              style={{ fontSize: to960Cqw(20) }}
            >
              {ut.universityTitle}
            </p>
            <p
              className="font-bold text-white/95 leading-snug truncate max-w-full"
              style={{ fontSize: to960Cqw(19.5), marginTop: to960Cqw(2) }}
            >
              {ut.facultyTitle}
            </p>
          </div>

          {/* Top-Right Official ICPC Emblem */}
          {ut.showIcpcHeaderLogo && (
            <div
              dir="ltr"
              className="absolute flex items-center gap-1.5"
              style={{ right: '3.2%', top: '16%', height: '64%' }}
            >
              <div className="flex flex-col items-end justify-center text-right">
                <span
                  className="font-black tracking-tight text-white leading-none"
                  style={{ fontSize: to960Cqw(30) }}
                >
                  icpc
                </span>
                <span
                  className="font-semibold text-slate-200 leading-[1.15] mt-0.5"
                  style={{ fontSize: to960Cqw(8.5) }}
                >
                  International Collegiate
                  <br />
                  Programming Contest
                </span>
              </div>
              <svg
                viewBox="0 0 64 64"
                className="h-[72%] w-auto shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M16 10h32v14c0 9-7 16-16 16s-16-7-16-16V10zm-8 4h8v10c-5 0-8-4-8-10zm40 0h8c0 6-3 10-8 10V14zM28 40h8v10h-8zm-10 10h28v5H18z"
                  fill={ut.goldColor}
                />
                <rect x="20" y="16" width="24" height="3.5" rx="1.5" fill={ut.navyColor} />
                <rect x="20" y="22" width="24" height="3.5" rx="1.5" fill={ut.navyColor} />
              </svg>
            </div>
          )}
        </button>

        {/* Center Floating Plaque + Overlapping Gold Instructor Badge */}
        <div
          className="absolute z-20"
          style={{
            left: '16.15%',
            top: '36.17%',
            width: '63.91%',
            height: '14.2%',
          }}
        >
          <button
            type="button"
            dir="ltr"
            onClick={onSelectTextSection}
            aria-label="ویرایش متن پلاک مرکزی و مدرس"
            style={{
              backgroundColor: ut.navyColor,
              borderRadius: to960Cqw(22),
              border: `${to960Cqw(3)} solid #FFFFFF`,
              boxShadow: '0 10px 26px rgba(15, 23, 42, 0.34)',
            }}
            className="relative flex h-[82%] w-full items-center px-[4.5%] text-center transition-transform hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            {ut.showCenterIcon && (
              <div className="flex w-[22%] shrink-0 items-center justify-center" dir="ltr">
                <svg viewBox="0 0 80 64" className="w-full h-auto text-white" aria-hidden="true">
                  <rect
                    x="10"
                    y="8"
                    width="60"
                    height="38"
                    rx="5"
                    fill="#FFFFFF"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <rect x="16" y="14" width="48" height="26" rx="2" fill={ut.navyColor} />
                  <text
                    x="40"
                    y="32"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="16"
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    &lt;/&gt;
                  </text>
                  <path d="M4 50h72l-4 7H8z" fill="#FFFFFF" />
                </svg>
              </div>
            )}

            <div dir="rtl" className="flex flex-1 flex-col items-center justify-center pb-[4%]">
              <h1
                className="w-full leading-tight"
                style={{
                  fontFamily: titleFontCss,
                  fontSize: to960Cqw(Math.max(20, Math.round(ts.titleFontSize * 0.72))),
                  fontWeight: ts.titleWeight,
                  color: ts.titleColor,
                  textShadow: shadowCss,
                }}
              >
                {ut.plaqueTitle}
              </h1>

              {ut.eventHighlight && (
                <div
                  dir="ltr"
                  className="mt-[2%] flex w-full items-center justify-center gap-[5%]"
                >
                  {ut.showHighlightLines && (
                    <span
                      className="h-[2px] w-[14%] rounded-full"
                      style={{ backgroundColor: ut.goldColor }}
                    />
                  )}
                  <span
                    className="italic font-black tracking-wide leading-none"
                    style={{
                      fontFamily: 'Amiri, Georgia, serif',
                      fontSize: to960Cqw(44),
                      color: ut.goldColor,
                    }}
                  >
                    {ut.eventHighlight}
                  </span>
                  {ut.showHighlightLines && (
                    <span
                      className="h-[2px] w-[14%] rounded-full"
                      style={{ backgroundColor: ut.goldColor }}
                    />
                  )}
                </div>
              )}
            </div>
          </button>

          {/* Overlapping Instructor Gold Pill */}
          {ut.showInstructorBadge && ut.instructorText && (
            <button
              type="button"
              onClick={onSelectTextSection}
              aria-label="ویرایش نشان مدرس دوره"
              style={{
                backgroundColor: ut.goldColor,
                color: ut.navyColor,
                fontFamily: subtitleFontCss,
                fontSize: to960Cqw(19.5),
                top: '62%',
                left: '17.5%',
                width: '65%',
                height: '38%',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.22)',
              }}
              className="absolute flex items-center justify-center rounded-full px-3 font-extrabold truncate transition-transform hover:scale-[1.01]"
            >
              {ut.instructorText}
            </button>
          )}
        </div>

        {/* Bottom Footer Interactive Layer */}
        <button
          type="button"
          onClick={onSelectTextSection}
          aria-label="ویرایش شعار و بخش پایینی پوستر"
          className="absolute inset-x-0 bottom-0 z-20 h-[16%] w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {/* Bottom-Left Trio Icons */}
          {ut.showFooterIcons && (
            <div
              dir="ltr"
              className="absolute flex items-center text-white/95"
              style={{ left: '5.5%', top: '34%', height: '42%', gap: to960Cqw(14) }}
            >
              <Lightbulb
                style={{ width: to960Cqw(32), height: to960Cqw(32) }}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="h-[62%] w-px bg-white/35" />
              <span
                className="font-mono-code font-bold leading-none"
                style={{ fontSize: to960Cqw(25) }}
              >
                &lt;/&gt;
              </span>
              <span className="h-[62%] w-px bg-white/35" />
              <Trophy
                style={{ width: to960Cqw(32), height: to960Cqw(32) }}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
          )}

          {/* Bottom-Right Persian Slogan */}
          <div
            className="absolute flex flex-col items-start justify-center text-right"
            style={{
              right: '4.5%',
              left: ut.showFooterIcons ? '39%' : '5%',
              top: '26%',
              bottom: '16%',
              fontFamily: titleFontCss,
            }}
          >
            <p
              className="font-extrabold leading-tight text-white"
              style={{ fontSize: to960Cqw(26) }}
            >
              <span>{ut.footerHeadline} </span>
              <span style={{ color: ut.goldColor }}>{ut.footerHighlight}</span>
            </p>
            <p
              className="font-medium leading-snug text-slate-200 mt-[2%]"
              style={{ fontSize: to960Cqw(17), fontFamily: subtitleFontCss }}
            >
              {ut.footerSubtitle}
            </p>
          </div>
        </button>

        {renderOverlays()}
        {renderAlignmentGuides()}
      </article>
    );
  }

  if (data.template === 'corporate-blue-gold' || customTemplate) {
    const isCustom = Boolean(customTemplate);
    const bgSrc = customTemplate ? customTemplate.backgroundSrc : CORPORATE_TEMPLATE_SRC;
    const aspectRatioStr = customTemplate
      ? `${customTemplate.naturalWidth} / ${customTemplate.naturalHeight}`
      : '1023 / 1537';
    const showTextBox = customTemplate ? customTemplate.showTextBox : true;
    const textBoxStyle = customTemplate
      ? {
          top: `${customTemplate.textRect.y}%`,
          left: `${customTemplate.textRect.x}%`,
          width: `${customTemplate.textRect.width}%`,
          height: `${customTemplate.textRect.height}%`,
        }
      : { top: '20.1%', left: '20.5%', width: '59%', height: '12.0%' };

    const rects = customTemplate
      ? customTemplate.photoRects.map((r) => ({
          top: `${r.y}%`,
          left: `${r.x}%`,
          width: `${r.width}%`,
          height: `${r.height}%`,
          radius: `${r.radius}px`,
        }))
      : CORPORATE_BOX_RECTS;

    const alignClass =
      ts.textAlign === 'right'
        ? 'items-start text-right'
        : ts.textAlign === 'left'
          ? 'items-end text-left'
          : 'items-center text-center';

    return (
      <article
        ref={articleRef}
        data-testid="poster-canvas"
        data-template={data.template}
        data-accent={data.accent}
        aria-label="پیش‌نمایش پوستر کلاس رفع اشکال ICPC"
        style={{
          containerType: 'inline-size',
          aspectRatio: aspectRatioStr,
          maxWidth: `${Math.round(460 * canvasZoom)}px`,
        }}
        className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-[#08245B] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)] select-none"
      >
        {/* Template Background Image */}
        <img
          src={bgSrc}
          alt={isCustom ? customTemplate!.name : 'قالب پوستر آبی و طلایی'}
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
        />

        {/* Text Box Plaque */}
        {showTextBox && (
          <button
            type="button"
            onClick={onSelectTextSection}
            aria-label="انتخاب و ویرایش متن و فونت بخش آبی"
            className={`absolute flex flex-col justify-center overflow-hidden rounded-lg px-2 transition-shadow hover:ring-1 hover:ring-amber-300/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${alignClass}`}
            style={textBoxStyle}
          >
            <div
              className={`w-full flex flex-col ${alignClass}`}
              style={{ transform: `translateY(${toCqw(ts.verticalOffset)})` }}
            >
              <h1
                className="w-full leading-[1.2] tracking-tight"
                style={{
                  fontFamily: titleFontCss,
                  fontSize: toCqw(ts.titleFontSize),
                  fontWeight: ts.titleWeight,
                  color: ts.titleColor,
                  textShadow: shadowCss,
                  textWrap: 'balance',
                }}
              >
                {data.title}
              </h1>
              {ts.showSubtitle && (
                <p
                  className="w-full"
                  style={{
                    fontFamily: subtitleFontCss,
                    fontSize: toCqw(ts.subtitleFontSize),
                    fontWeight: ts.subtitleWeight,
                    color: ts.subtitleColor,
                    lineHeight: ts.lineHeight,
                    marginTop: toCqw(ts.titleSubtitleGap),
                    textShadow: shadowCss,
                    textWrap: 'balance',
                  }}
                >
                  {data.subtitle}
                </p>
              )}
            </div>
          </button>
        )}

        {/* Photo Frames */}
        {rects.map((rect, idx) => {
          const slot = data.photoSlots[idx];
          if (!slot) return null;
          const isSelected = selectedSlotIndex === idx;
          const zoomPercent = Math.round(slot.adjustments.zoom * 100);
          const hasPhoto = Boolean(slot.src && slot.src.trim().length > 0);

          return (
            <div
              key={slot.id}
              className="group absolute"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }}
            >
              <button
                type="button"
                onPointerDown={(e) => {
                  if (!isSelected || !hasPhoto || !onPanSlot) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  panDragRef.current = {
                    slotIndex: idx,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startPanX: slot.adjustments.panX,
                    startPanY: slot.adjustments.panY,
                    frameW: Math.max(40, r.width),
                    frameH: Math.max(40, r.height),
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  const drag = panDragRef.current;
                  if (!drag || drag.slotIndex !== idx || !onPanSlot) return;
                  const dx = e.clientX - drag.startClientX;
                  const dy = e.clientY - drag.startClientY;
                  if (!drag.moved && Math.hypot(dx, dy) > 4) {
                    drag.moved = true;
                  }
                  if (drag.moved) {
                    const nextAdj = clampPhotoAdjustments({
                      ...slot.adjustments,
                      panX: Math.round(drag.startPanX + (dx / drag.frameW) * 100),
                      panY: Math.round(drag.startPanY + (dy / drag.frameH) * 100),
                    });
                    onPanSlot(idx, nextAdj.panX, nextAdj.panY);
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onClick={() => {
                  if (panDragRef.current?.moved) {
                    panDragRef.current = null;
                    return;
                  }
                  panDragRef.current = null;
                  onSelectSlot(idx);
                }}
                aria-label={`انتخاب و ویرایش عکس ${slot.label}`}
                aria-pressed={isSelected}
                style={{ borderRadius: rect.radius }}
                className={`h-full w-full overflow-hidden transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  hasPhoto
                    ? isSelected && onPanSlot
                      ? 'bg-transparent cursor-grab active:cursor-grabbing'
                      : 'bg-transparent'
                    : 'bg-slate-100/90 border-2 border-dashed border-slate-300 flex items-center justify-center'
                } ${
                  isSelected
                    ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-white'
                    : 'hover:ring-2 hover:ring-blue-400/70'
                }`}
              >
                {hasPhoto ? (
                  <PosterPhoto
                    src={slot.src}
                    alt={slot.label}
                    adjustments={slot.adjustments}
                    className="h-full w-full object-cover transition-transform duration-150 pointer-events-none"
                  />
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 px-2">
                    <ImagePlus className="h-4 w-4 text-blue-600" aria-hidden="true" />
                    <span>{slot.label} · افزودن عکس</span>
                  </span>
                )}
              </button>

              {isSelected && hasPhoto && (onChangeSlotZoom || onEditSlotSource) && (
                <div
                  dir="ltr"
                  className="absolute top-1 left-1 z-20 flex h-6 items-center gap-0.5 rounded-md bg-slate-900/85 px-1 text-white shadow-sm backdrop-blur-sm"
                >
                  {onChangeSlotZoom && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(idx, Number((slot.adjustments.zoom - 0.1).toFixed(2)))
                        }
                        disabled={slot.adjustments.zoom <= MIN_PHOTO_ZOOM}
                        aria-label={`کوچک کردن عکس ${slot.label}`}
                        title="کوچک‌تر کردن عکس"
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeSlotZoom(idx, 1)}
                        aria-label={`بازنشانی اندازه عکس ${slot.label}`}
                        title="بازگشت به ۱۰۰٪"
                        className="px-1 font-mono-code text-[10px] font-bold tabular-nums hover:text-amber-300"
                      >
                        {zoomPercent}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSlotZoom(idx, Number((slot.adjustments.zoom + 0.1).toFixed(2)))
                        }
                        disabled={slot.adjustments.zoom >= MAX_PHOTO_ZOOM}
                        aria-label={`بزرگ کردن عکس ${slot.label}`}
                        title="بزرگ‌تر کردن عکس"
                        className="flex h-4.5 w-4.5 items-center justify-center rounded hover:bg-white/20 disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  {onEditSlotSource && (
                    <button
                      type="button"
                      onClick={() => onEditSlotSource(idx)}
                      aria-label={`ویرایش عکس اصلی ${slot.label}`}
                      title="ویرایش عکس اصلی (برش، فیلتر، قلم محو)"
                      className="ml-0.5 border-l border-white/20 pl-1 flex h-4.5 items-center justify-center rounded hover:text-amber-300"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {renderOverlays()}
        {renderAlignmentGuides()}
      </article>
    );
  }

  const isDark = data.template === 'contest-dark';
  const isSwiss = data.template === 'swiss-grid';
  const palette = ACCENT_PALETTES[data.accent];
  const topics = formatTopicList(data.topicsText);
  const activeHeroSrc = data.aiBackgroundUrl || data.photoSlots[0]?.src || data.heroPhotoSrc;

  return (
    <article
      ref={articleRef}
      data-testid="poster-canvas"
      data-template={data.template}
      data-accent={data.accent}
      aria-label="پیش‌نمایش پوستر کلاس رفع اشکال ICPC"
      style={{
        containerType: 'inline-size',
        maxWidth: `${Math.round(500 * canvasZoom)}px`,
      }}
      className={`relative w-full aspect-[3/4] overflow-hidden rounded-xl border transition-colors duration-200 flex flex-col justify-between shadow-[0_24px_60px_-20px_rgba(15,23,42,0.22)] ${
        isDark
          ? 'bg-[#0B1120] text-slate-100 border-slate-800'
          : isSwiss
            ? 'bg-[#F8FAFC] text-slate-900 border-slate-300'
            : 'bg-white text-slate-900 border-slate-200'
      }`}
    >
      {(isSwiss || isDark) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: isDark
              ? 'linear-gradient(to right, rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.06) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.045) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
      )}

      <div className="relative z-10 grid grid-cols-3 h-2 w-full shrink-0" aria-hidden="true">
        <div className="bg-[#1D4ED8]" />
        <div className="bg-[#D97706]" />
        <div className="bg-[#DC2626]" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-between px-5 py-3.5 sm:px-6 sm:py-4">
        <div>
          <div
            className={`flex items-center justify-between gap-3 pb-2 border-b ${
              isDark ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <p
              className="text-[11px] sm:text-xs font-semibold tracking-tight truncate"
              style={{ color: isDark ? '#93C5FD' : palette.primary }}
            >
              {data.kicker}
            </p>
            <span
              dir="ltr"
              className={`font-mono-code text-[11px] sm:text-xs font-bold tracking-wider shrink-0 ${
                isDark ? 'text-slate-300' : 'text-slate-800'
              }`}
            >
              ICPC · PREP
            </span>
          </div>

          <div className="mt-2.5 sm:mt-3">
            <h1
              className="text-xl sm:text-[28px] leading-[1.2] tracking-tight"
              style={{
                fontFamily: titleFontCss,
                fontWeight: ts.titleWeight,
                textWrap: 'balance',
              }}
            >
              {data.title}
            </h1>
            {ts.showSubtitle && (
              <p
                className="mt-1 text-xs sm:text-[13px] leading-snug"
                style={{
                  fontFamily: subtitleFontCss,
                  fontWeight: ts.subtitleWeight,
                  color: isDark ? '#60A5FA' : palette.primary,
                }}
              >
                {data.subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="my-2.5 flex flex-col gap-2">
          <div
            className={`relative overflow-hidden rounded-lg border ${
              isDark ? 'border-slate-700/80' : 'border-slate-200'
            } ${data.showGalleryStrip ? 'aspect-[16/9.5]' : 'aspect-[16/12]'}`}
          >
            {activeHeroSrc ? (
              <PosterPhoto
                src={activeHeroSrc}
                alt="تصویر اصلی کلاس رفع اشکال مسابقه ICPC"
                adjustments={data.photoSlots[0]?.adjustments}
                onClick={() => onInspectPhoto(activeHeroSrc)}
                className="h-full w-full object-cover cursor-zoom-in transition-transform duration-300 hover:scale-[1.02]"
              />
            ) : (
              <div
                className={`flex h-full w-full flex-col items-center justify-center gap-1.5 ${
                  isDark ? 'bg-slate-800/70 text-slate-300' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <ImagePlus className="h-6 w-6 opacity-70" aria-hidden="true" />
                <span className="text-xs font-medium">عکسی انتخاب نشده است</span>
              </div>
            )}
          </div>

          {data.showGalleryStrip && data.galleryPhotoSrcs.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {data.galleryPhotoSrcs.slice(0, 3).map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => onInspectPhoto(src)}
                  aria-label={`بزرگنمایی تصویر کارگاه ${index + 1}`}
                  className={`group relative overflow-hidden rounded-md aspect-[16/10] border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isDark ? 'border-slate-700/80' : 'border-slate-200'
                  }`}
                >
                  <PosterPhoto
                    src={src}
                    alt={`تصویر ${index + 1} از جلسه رفع اشکال ICPC`}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <p
            className={`text-[11px] sm:text-[13px] leading-relaxed ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            {data.goalText}
          </p>

          <div>
            <h2
              className={`text-[11px] sm:text-xs font-extrabold mb-1.5 ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              محورهای تمرین و رفع اشکال
            </h2>
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              {topics.slice(0, 4).map((topic, idx) => (
                <div
                  key={`${idx}-${topic}`}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[10px] sm:text-[11px] leading-snug font-medium ${
                    isDark
                      ? 'bg-slate-900/90 border-slate-800 text-slate-200'
                      : 'bg-slate-50/90 border-slate-200 text-slate-800'
                  }`}
                >
                  <span>{topic}</span>
                  <span
                    dir="ltr"
                    className="font-mono-code text-[10px] font-bold shrink-0"
                    style={{ color: isDark ? '#60A5FA' : palette.primary }}
                  >
                    0{idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {renderOverlays()}
      {renderAlignmentGuides()}
    </article>
  );
}
