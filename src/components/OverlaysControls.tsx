import { useRef, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ImagePlus,
  QrCode,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  clampOverlay,
  POSTER_FONT_OPTIONS,
  type PosterFontId,
  type PosterOverlay,
} from '../utils/posterConfig';

const OVERLAY_TEXT_COLORS = ['#FFFFFF', '#FDE68A', '#0F172A', '#1D4ED8', '#10B981'];
const OVERLAY_BG_COLORS = ['#0F172A', '#1D4ED8', '#B45309', '#FFFFFF', 'transparent'];

function luminance(hex: string): number | null {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return null;
  const rgb = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function getContrastRatio(foreground: string, background: string): number | null {
  const a = luminance(foreground);
  const b = luminance(background);
  if (a === null || b === null) return null;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

interface OverlaysControlsProps {
  overlays: PosterOverlay[];
  selectedOverlayId: string | null;
  onSelectOverlay: (id: string | null) => void;
  onAddOverlay: (overlay: PosterOverlay) => void;
  onUpdateOverlay: (id: string, patch: Partial<PosterOverlay>) => void;
  onRemoveOverlay: (id: string) => void;
  onMoveOverlayOrder: (id: string, direction: 'up' | 'down') => void;
}

export function OverlaysControls({
  overlays,
  selectedOverlayId,
  onSelectOverlay,
  onAddOverlay,
  onUpdateOverlay,
  onRemoveOverlay,
  onMoveOverlayOrder,
}: OverlaysControlsProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const selected = overlays.find((o) => o.id === selectedOverlayId) ?? overlays[0] ?? null;

  const handleAddTextBadge = () => {
    const id = `ov-text-${Date.now()}`;
    const next = clampOverlay({
      id,
      type: 'text',
      x: 52,
      y: 86,
      width: 40,
      text: 'ثبت‌نام و اطلاعات بیشتر در کانال انجمن',
      fontFamily: 'vazirmatn',
      fontSize: 20,
      color: '#FFFFFF',
      bgColor: '#0F172A',
      borderColor: '#FBBF24',
      radius: 14,
      opacity: 100,
      rotation: 0,
    });
    onAddOverlay(next);
  };

  const handleAddQrCode = () => {
    const id = `ov-qr-${Date.now()}`;
    const next = clampOverlay({
      id,
      type: 'qr',
      x: 6,
      y: 78,
      width: 19,
      qrValue: 'https://icpc.global',
      qrColor: '#0F172A',
      qrBgColor: '#FFFFFF',
      qrLabel: 'اسکن برای ثبت‌نام',
      opacity: 100,
      rotation: 0,
    });
    onAddOverlay(next);
  };

  const handleUploadLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const id = `ov-logo-${Date.now()}`;
      const cleanLabel = file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'لوگو';
      onAddOverlay(
        clampOverlay({
          id,
          type: 'logo',
          x: 74,
          y: 4,
          width: 18,
          imageSrc: reader.result,
          label: cleanLabel,
          opacity: 100,
          rotation: 0,
        }),
      );
    };
    reader.readAsDataURL(file);
  };

  const handleDuplicate = (ov: PosterOverlay) => {
    const id = `ov-${ov.type}-${Date.now()}`;
    onAddOverlay(
      clampOverlay({
        ...ov,
        id,
        x: Math.min(80, ov.x + 4),
        y: Math.min(86, ov.y + 4),
      }),
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2.5 text-xs leading-relaxed text-blue-950">
        عناصر شناور مثل <strong>متن آزاد / نشان</strong>، <strong>QR کد ثبت‌نام</strong> یا{' '}
        <strong>لوگو</strong> را اضافه کنید و مستقیماً روی پوستر جابه‌جا یا تغییر اندازه دهید.
      </div>

      {/* Add Layer Buttons */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={handleAddTextBadge}
          className="inline-flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-800 hover:border-blue-500 hover:bg-blue-50/60"
        >
          <Type className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
          <span>متن / نشان</span>
        </button>
        <button
          type="button"
          onClick={handleAddQrCode}
          className="inline-flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-800 hover:border-blue-500 hover:bg-blue-50/60"
        >
          <QrCode className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
          <span>QR کد لینک</span>
        </button>
        <button
          type="button"
          onClick={() => logoInputRef.current?.click()}
          className="inline-flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-800 hover:border-blue-500 hover:bg-blue-50/60"
        >
          <ImagePlus className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
          <span>لوگو / استیکر</span>
        </button>
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          aria-label="انتخاب تصویر لوگو برای لایه پوستر"
          onChange={handleUploadLogo}
          className="hidden"
        />
      </div>

      {/* Layer Stack */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            لایه‌های روی پوستر ({overlays.length})
          </span>
        </div>

        {overlays.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-5 text-center text-[11px] text-slate-500">
            هنوز لایه اضافه‌ای روی پوستر قرار نگرفته است. یکی از دکمه‌های بالا را بزنید.
          </div>
        ) : (
          <div className="space-y-1.5">
            {overlays.map((ov, idx) => {
              const active = selected?.id === ov.id;
              const title =
                ov.type === 'text'
                  ? ov.label || ov.text || 'متن شناور'
                  : ov.type === 'qr'
                    ? `QR · ${ov.qrLabel || ov.qrValue || 'لینک'}`
                    : `لوگو · ${ov.label || 'تصویر'}`;

              return (
                <div
                  key={ov.id}
                  className={`flex items-center gap-1.5 rounded-lg border p-2 transition-colors ${
                    active ? 'border-blue-600 bg-blue-50/70' : 'border-slate-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectOverlay(ov.id)}
                    className="flex-1 text-right text-xs font-semibold text-slate-900 truncate"
                  >
                    {title}
                  </button>
                  <button
                    type="button"
                    aria-label="بالا بردن لایه"
                    disabled={idx === overlays.length - 1}
                    onClick={() => onMoveOverlayOrder(ov.id, 'up')}
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="پایین بردن لایه"
                    disabled={idx === 0}
                    onClick={() => onMoveOverlayOrder(ov.id, 'down')}
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`تکثیر لایه ${title}`}
                    onClick={() => handleDuplicate(ov)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`حذف لایه ${title}`}
                    onClick={() => onRemoveOverlay(ov.id)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Layer Inspector */}
      {selected && (
        <div className="border-t border-slate-200 pt-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900">بازرس هوشمند عنصر</h3>
              <p className="mt-0.5 text-[9px] text-slate-500">تنظیمات متناسب با نوع لایه انتخاب‌شده</p>
            </div>
            <span className="rounded-full bg-violet-50 px-2 py-1 text-[9px] font-black text-violet-800">{selected.type === 'text' ? 'متن' : selected.type === 'qr' ? 'QR' : 'لوگو'}</span>
          </div>

          {selected.type === 'text' && (() => {
            const contrast = selected.bgColor && selected.bgColor !== 'transparent'
              ? getContrastRatio(selected.color || '#FFFFFF', selected.bgColor)
              : null;
            const semantic = `${selected.label || ''} ${selected.text || ''}`;
            const kindHint = /تاریخ|زمان|ساعت/.test(semantic)
              ? 'برای تاریخ و زمان، فونت خوانا و فضای فشرده با تراز یکدست انتخاب کن.'
              : /مکان|آدرس|نشانی/.test(semantic)
                ? 'برای مکان، آیکون یا نشان کوچک و کنتراست بالا خوانایی را بهتر می‌کند.'
                : /مدرس|سخنران|استاد/.test(semantic)
                  ? 'نام سخنران را از توضیحات جدا کن و وزن قلم را روی ضخیم یا متوسط بگذار.'
                  : /ثبت|تماس|لینک/.test(semantic)
                    ? 'برای فراخوان، پس‌زمینه مشخص و متن کوتاه با کنتراست زیاد مناسب‌تر است.'
                    : 'عنوان کوتاه را درشت‌تر و متن توضیحی را با فاصله خطوط بیشتر تنظیم کن.';
            return (
              <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-black text-violet-950"><span className="text-sm">✦</span> پیشنهاد هوشمند برای این لایه</div>
                <p className="text-[10px] leading-5 text-violet-900/80">{kindHint}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => onUpdateOverlay(selected.id, { bgColor: '#0F172A', color: '#FFFFFF', borderColor: '#FBBF24', radius: 22, padding: 14, fontSize: Math.max(18, selected.fontSize ?? 22), fontWeight: 900, shadow: true, textAlign: 'center' })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">نشان برجسته</button>
                  <button type="button" onClick={() => onUpdateOverlay(selected.id, { bgColor: 'transparent', color: '#FFFFFF', borderColor: 'transparent', radius: 0, padding: 2, fontWeight: 700, shadow: true, textAlign: 'right' })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">متن مینیمال</button>
                  <button type="button" onClick={() => onUpdateOverlay(selected.id, { bgColor: '#FBBF24', color: '#0F172A', borderColor: '#FDE68A', radius: 10, padding: 12, fontSize: Math.max(18, selected.fontSize ?? 22), fontWeight: 900, shadow: false, textAlign: 'center' })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">هایلایت طلایی</button>
                  <button type="button" onClick={() => onUpdateOverlay(selected.id, { bgColor: '#0F172A', color: '#E2E8F0', borderColor: '#334155', radius: 8, padding: 10, fontSize: 16, fontWeight: 500, shadow: false, textAlign: 'right' })} className="rounded-lg border border-violet-200 bg-white px-2 py-2 text-[10px] font-bold text-slate-700 hover:border-violet-400">فوتر اطلاعاتی</button>
                </div>
                {contrast !== null ? (
                  <div className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-[10px] ${contrast >= 4.5 ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-950'}`}>
                    <span>کنتراست متن و پس‌زمینه</span>
                    <strong dir="ltr">{contrast.toFixed(2)}:1 · {contrast >= 4.5 ? 'خوب' : 'نیازمند اصلاح'}</strong>
                  </div>
                ) : <div className="rounded-lg bg-white/80 px-2.5 py-2 text-[9px] leading-5 text-slate-600">پس‌زمینه شفاف است؛ کنتراست نهایی به تصویری بستگی دارد که پشت این لایه قرار می‌گیرد.</div>}
              </div>
            );
          })()}
          {selected.type === 'qr' && <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-[10px] leading-5 text-sky-950"><strong>راهنمای QR:</strong> کادر سفید اطراف کد را حفظ کن، از پس‌زمینه شلوغ دوری کن و قبل از خروجی، لینک را با موبایل آزمایش کن.</div>}
          {selected.type === 'logo' && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[10px] leading-5 text-emerald-950"><strong>راهنمای لوگو:</strong> فضای خالی اطراف لوگو را نگه دار، نسبت تصویر را حفظ کن و آن را روی متن یا چهره‌ها قرار نده.</div>}

          {selected.type === 'text' && (
            <>
              <div className="grid grid-cols-1 gap-2">
                <div>
                  <label htmlFor="overlay-label" className="block text-[11px] font-semibold text-slate-700 mb-1">نام بخش در پنل لایه‌ها</label>
                  <input id="overlay-label" type="text" value={selected.label ?? ''} onChange={(e) => onUpdateOverlay(selected.id, { label: e.target.value })} className="h-8 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none" placeholder="مثلاً تاریخ و ساعت" />
                </div>
                <div>
                  <label htmlFor="overlay-text-val" className="block text-[11px] font-semibold text-slate-700 mb-1">متن قابل نمایش</label>
                  <textarea id="overlay-text-val" rows={2} value={selected.text ?? ''} onChange={(e) => onUpdateOverlay(selected.id, { text: e.target.value })} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold leading-6 text-slate-900 focus:border-blue-600 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="overlay-font" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    فونت
                  </label>
                  <select
                    id="overlay-font"
                    value={selected.fontFamily ?? 'vazirmatn'}
                    onChange={(e) =>
                      onUpdateOverlay(selected.id, { fontFamily: e.target.value as PosterFontId })
                    }
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800"
                  >
                    {POSTER_FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="overlay-font-size" className="font-semibold text-slate-700">
                      اندازه قلم
                    </label>
                    <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                      {selected.fontSize ?? 22}px
                    </span>
                  </div>
                  <input
                    id="overlay-font-size"
                    type="range"
                    min={12}
                    max={48}
                    step={1}
                    value={selected.fontSize ?? 22}
                    onChange={(e) =>
                      onUpdateOverlay(selected.id, { fontSize: Number(e.target.value) })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="overlay-weight" className="mb-1 block text-[11px] font-semibold text-slate-700">ضخامت قلم</label>
                  <select id="overlay-weight" value={selected.fontWeight ?? 700} onChange={(e) => onUpdateOverlay(selected.id, { fontWeight: Number(e.target.value) as 400 | 500 | 700 | 900 })} className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800">
                    <option value={400}>معمولی</option><option value={500}>متوسط</option><option value={700}>ضخیم</option><option value={900}>خیلی ضخیم</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="overlay-align" className="mb-1 block text-[11px] font-semibold text-slate-700">تراز متن</label>
                  <select id="overlay-align" value={selected.textAlign ?? 'center'} onChange={(e) => onUpdateOverlay(selected.id, { textAlign: e.target.value as 'right' | 'center' | 'left' })} className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800">
                    <option value="right">راست‌چین</option><option value="center">وسط‌چین</option><option value="left">چپ‌چین</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px]"><label htmlFor="overlay-leading" className="font-semibold text-slate-700">فاصله خطوط</label><span dir="ltr" className="font-mono-code">{(selected.lineHeight ?? 1.35).toFixed(2)}</span></div>
                  <input id="overlay-leading" type="range" min={1} max={2.2} step={0.05} value={selected.lineHeight ?? 1.35} onChange={(e) => onUpdateOverlay(selected.id, { lineHeight: Number(e.target.value) })} className="w-full accent-blue-700" />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px]"><label htmlFor="overlay-padding" className="font-semibold text-slate-700">حاشیه داخلی</label><span dir="ltr" className="font-mono-code">{selected.padding ?? 10}px</span></div>
                  <input id="overlay-padding" type="range" min={0} max={30} step={1} value={selected.padding ?? 10} onChange={(e) => onUpdateOverlay(selected.id, { padding: Number(e.target.value) })} className="w-full accent-blue-700" />
                </div>
                <label className="col-span-2 inline-flex items-center gap-2 text-[11px] font-semibold text-slate-700"><input type="checkbox" checked={selected.shadow !== false} onChange={(e) => onUpdateOverlay(selected.id, { shadow: e.target.checked })} className="accent-blue-700" /> سایه نرم برای خوانایی</label>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-700">رنگ متن</span>
                  <div className="flex items-center gap-1.5">
                    {OVERLAY_TEXT_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        aria-label={`رنگ متن لایه ${col}`}
                        onClick={() => onUpdateOverlay(selected.id, { color: col })}
                        className={`h-5 w-5 rounded border ${
                          selected.color === col ? 'border-blue-600 ring-2 ring-blue-600/30' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="رنگ دلخواه متن لایه"
                      value={selected.color || '#FFFFFF'}
                      onChange={(e) => onUpdateOverlay(selected.id, { color: e.target.value })}
                      className="h-5 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-700">پس‌زمینه</span>
                  <div className="flex items-center gap-1.5">
                    {OVERLAY_BG_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        aria-label={`پس‌زمینه لایه ${col}`}
                        onClick={() => onUpdateOverlay(selected.id, { bgColor: col })}
                        className={`h-5 w-5 rounded border text-[9px] font-bold ${
                          selected.bgColor === col
                            ? 'border-blue-600 ring-2 ring-blue-600/30'
                            : 'border-slate-300'
                        }`}
                        style={{
                          backgroundColor: col === 'transparent' ? '#FFFFFF' : col,
                          backgroundImage:
                            col === 'transparent'
                              ? 'linear-gradient(45deg, transparent 45%, #ef4444 45%, #ef4444 55%, transparent 55%)'
                              : undefined,
                        }}
                      />
                    ))}
                    <input type="color" aria-label="رنگ دلخواه پس‌زمینه لایه" value={selected.bgColor && selected.bgColor !== 'transparent' ? selected.bgColor : '#0F172A'} onChange={(e) => onUpdateOverlay(selected.id, { bgColor: e.target.value })} className="h-5 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0" />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                <span className="text-[11px] font-semibold text-slate-700">رنگ حاشیه کادر</span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1 text-[10px] text-slate-600"><input type="checkbox" checked={selected.borderColor === 'transparent'} onChange={(e) => onUpdateOverlay(selected.id, { borderColor: e.target.checked ? 'transparent' : '#FBBF24' })} className="accent-blue-700" /> بدون حاشیه</label>
                  <input type="color" aria-label="رنگ دلخواه حاشیه لایه" value={selected.borderColor && selected.borderColor !== 'transparent' ? selected.borderColor : '#FBBF24'} onChange={(e) => onUpdateOverlay(selected.id, { borderColor: e.target.value })} className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-transparent p-0" />
                </div>
              </div>
            </>
          )}

          {selected.type === 'qr' && (
            <div className="space-y-2.5">
              <div>
                <label htmlFor="overlay-qr-url" className="block text-[11px] font-semibold text-slate-700 mb-1">
                  لینک یا متن داخل QR کد
                </label>
                <input
                  id="overlay-qr-url"
                  type="text"
                  dir="ltr"
                  value={selected.qrValue ?? ''}
                  onChange={(e) => onUpdateOverlay(selected.id, { qrValue: e.target.value })}
                  placeholder="https://t.me/icpc_class"
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono-code text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="overlay-qr-label" className="block text-[11px] font-semibold text-slate-700 mb-1">
                  برچسب زیر QR کد
                </label>
                <input
                  id="overlay-qr-label"
                  type="text"
                  value={selected.qrLabel ?? ''}
                  onChange={(e) => onUpdateOverlay(selected.id, { qrLabel: e.target.value })}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {selected.type === 'logo' && (
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>افزودن لوگوی دیگر</span>
            </button>
          )}

          {/* Shared Position / Width / Opacity / Rotation */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="ov-width" className="font-semibold text-slate-700">
                  عرض / اندازه
                </label>
                <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                  {Math.round(selected.width)}%
                </span>
              </div>
              <input
                id="ov-width"
                type="range"
                min={10}
                max={88}
                step={1}
                value={selected.width}
                onChange={(e) => onUpdateOverlay(selected.id, { width: Number(e.target.value) })}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="ov-opacity" className="font-semibold text-slate-700">
                  شفافیت
                </label>
                <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">
                  {selected.opacity}%
                </span>
              </div>
              <input
                id="ov-opacity"
                type="range"
                min={20}
                max={100}
                step={5}
                value={selected.opacity}
                onChange={(e) => onUpdateOverlay(selected.id, { opacity: Number(e.target.value) })}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="ov-x" className="font-semibold text-slate-700">افقی X</label>
                <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">{Math.round(selected.x)}%</span>
              </div>
              <input
                id="ov-x"
                type="range"
                min={0}
                max={Math.max(0, 100 - Math.round(selected.width))}
                step={1}
                value={selected.x}
                onChange={(e) => onUpdateOverlay(selected.id, { x: Number(e.target.value) })}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="ov-y" className="font-semibold text-slate-700">عمودی Y</label>
                <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">{Math.round(selected.y)}%</span>
              </div>
              <input
                id="ov-y"
                type="range"
                min={0}
                max={92}
                step={1}
                value={selected.y}
                onChange={(e) => onUpdateOverlay(selected.id, { y: Number(e.target.value) })}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <label htmlFor="ov-rot" className="font-semibold text-slate-700">چرخش</label>
                <span dir="ltr" className="font-mono-code text-slate-600 tabular-nums">{selected.rotation}°</span>
              </div>
              <input
                id="ov-rot"
                type="range"
                min={-30}
                max={30}
                step={1}
                value={selected.rotation}
                onChange={(e) => onUpdateOverlay(selected.id, { rotation: Number(e.target.value) })}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
