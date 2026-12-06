import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDownToLine,
  Check,
  ChevronLeft,
  FileImage,
  ImagePlus,
  LayoutGrid,
  LoaderCircle,
  RefreshCw,
  ScanSearch,
  Sparkles,
  WandSparkles,
  X,
} from 'lucide-react';
import type { CustomPosterTemplate } from '../utils/posterConfig';
import {
  buildCustomTemplateFromAnalysis,
  buildPosterLayoutAlternatives,
  type PosterLayoutAlternative,
  type PosterReferenceAnalysis,
} from '../utils/designEngine';

interface PosterDesignEngineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTemplate: (template: CustomPosterTemplate) => void;
}

interface ImageSource {
  dataUrl: string;
  analysisDataUrl: string;
  width: number;
  height: number;
  name: string;
}

function prepareAnalysisImage(dataUrl: string): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('ساخت تصویر تحلیل ممکن نشد.'));
        return;
      }
      context.drawImage(image, 0, 0, width, height);
      resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.88), width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => reject(new Error('فایل تصویر قابل خواندن نیست.'));
    image.src = dataUrl;
  });
}

export function PosterDesignEngineModal({ isOpen, onClose, onCreateTemplate }: PosterDesignEngineModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [source, setSource] = useState<ImageSource | null>(null);
  const [analysis, setAnalysis] = useState<PosterReferenceAnalysis | null>(null);
  const [selectedLayoutId, setSelectedLayoutId] = useState<PosterLayoutAlternative['id']>('faithful');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('قالب بازسازی‌شده هوشمند');
  const alternatives = useMemo(
    () => (analysis ? buildPosterLayoutAlternatives(analysis) : []),
    [analysis],
  );
  const selectedLayout = alternatives.find((layout) => layout.id === selectedLayoutId) ?? alternatives[0];

  if (!isOpen) return null;

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    setAnalysis(null);
    if (!file.type.startsWith('image/')) {
      setError('لطفاً یک فایل تصویری انتخاب کنید.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError('حجم تصویر نباید بیشتر از ۲۵ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      try {
        const prepared = await prepareAnalysisImage(reader.result);
        setSource({
          dataUrl: reader.result,
          analysisDataUrl: prepared.dataUrl,
          width: prepared.width,
          height: prepared.height,
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 42) || 'پوستر مرجع',
        });
        setTemplateName(`بازسازی · ${file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'پوستر'}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'خواندن تصویر ناموفق بود.');
      }
    };
    reader.onerror = () => setError('خواندن فایل از دستگاه ناموفق بود.');
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!source) {
      setError('ابتدا تصویر پوستر نمونه را انتخاب کنید.');
      return;
    }
    setIsAnalyzing(true);
    setError(null);
    try {
      const response = await fetch('/api/reconstruct-poster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: source.analysisDataUrl }),
      });
      const result = await response.json() as { error?: string; analysis?: PosterReferenceAnalysis };
      if (!response.ok || !result.analysis) throw new Error(result.error || 'تحلیل پوستر انجام نشد.');
      setAnalysis(result.analysis);
      setSelectedLayoutId('faithful');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارتباط با موتور تحلیل برقرار نشد.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCreate = () => {
    if (!analysis || !selectedLayout || !source) return;
    onCreateTemplate(
      buildCustomTemplateFromAnalysis(
        templateName,
        analysis,
        selectedLayout,
        source.width,
        source.height,
      ),
    );
    setSource(null);
    setAnalysis(null);
    setError(null);
    onClose();
  };

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const renderZone = (rect: { x: number; y: number; width: number; height: number }, label: string, kind: 'title' | 'photo' | 'info', key: string) => {
    const palette = kind === 'title'
      ? 'border-amber-300 bg-amber-400/25 text-amber-950'
      : kind === 'photo'
        ? 'border-sky-300 bg-sky-400/20 text-sky-950'
        : 'border-emerald-300 bg-emerald-400/20 text-emerald-950';
    const tag = kind === 'title' ? 'عنوان' : kind === 'photo' ? 'عکس' : 'اطلاعات';
    return (
      <div
        key={key}
        className={`absolute overflow-hidden rounded-md border-2 ${palette}`}
        style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.width}%`, height: `${rect.height}%` }}
      >
        <span className="absolute right-1 top-1 max-w-[90%] truncate rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-black shadow-sm sm:text-[10px]">
          {tag} · {label}
        </span>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-md sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) handleClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="design-engine-title" dir="rtl" className="flex max-h-[96vh] w-full max-w-[1440px] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#f4f6fb] shadow-[0_30px_100px_rgba(0,0,0,.42)]">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><WandSparkles className="h-5 w-5" /></div>
            <div className="min-w-0">
              <h2 id="design-engine-title" className="truncate text-sm font-black text-slate-950 sm:text-base">موتور بازسازی و چیدمان هوشمند</h2>
              <p className="mt-0.5 text-[10px] font-medium text-slate-500 sm:text-xs">Poster Design Engine · تحلیل مرجع، ساخت قالب و پیشنهاد ترکیب‌بندی</p>
            </div>
          </div>
          <button type="button" onClick={handleClose} aria-label="بستن موتور طراحی" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><X className="h-4 w-4" /></button>
        </header>

        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-4 p-3 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900">۱. پوستر نمونه را وارد کن</h3>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">از یک پوستر کامل، تصویر نمونه یا طرحی که می‌خواهی ساختارش بازسازی شود استفاده کن.</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:border-violet-300 hover:bg-violet-50"><FileImage className="h-4 w-4" />انتخاب تصویر</button>
                <button type="button" onClick={handleAnalyze} disabled={!source || isAnalyzing} className="inline-flex h-9 items-center gap-2 rounded-xl bg-violet-700 px-3 text-xs font-black text-white shadow-lg shadow-violet-900/15 hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50">
                  {isAnalyzing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
                  {isAnalyzing ? 'در حال تحلیل...' : 'تحلیل و بازسازی'}
                </button>
              </div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} className="hidden" />
            </div>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-6 text-red-800">{error}</div>}

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_270px]">
              <div className="flex min-h-[380px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-[linear-gradient(45deg,#e8edf5_25%,transparent_25%,transparent_75%,#e8edf5_75%),linear-gradient(45deg,#e8edf5_25%,#fff_25%,#fff_75%,#e8edf5_75%)] bg-[length:24px_24px] bg-[position:0_0,12px_12px] p-3 sm:min-h-[540px] sm:p-5">
                {source ? (
                  <div className="relative max-h-[72vh] w-full overflow-hidden rounded-lg bg-white shadow-[0_18px_50px_rgba(15,23,42,.2)]" style={{ aspectRatio: `${source.width}/${source.height}`, maxWidth: `${Math.min(680, 540 * source.width / source.height)}px` }}>
                    <img src={source.dataUrl} alt="پوستر نمونه برای بازسازی" className="absolute inset-0 h-full w-full object-fill" />
                    {analysis && selectedLayout && <div className="absolute inset-0">
                      {renderZone(selectedLayout.titleRect, 'عنوان و زیرعنوان', 'title', 'title')}
                      {selectedLayout.photoRects.map((rect, index) => renderZone(rect, `کادر ${index + 1}`, 'photo', `photo-${index}`))}
                      {selectedLayout.additionalTextRegions.map((region, index) => renderZone(region, region.label, 'info', `info-${index}`))}
                    </div>}
                    {!analysis && <div className="absolute bottom-2 right-2 rounded-lg bg-slate-950/75 px-2.5 py-1.5 text-[10px] font-bold text-white">تصویر مرجع · آماده تحلیل</div>}
                  </div>
                ) : (
                  <button type="button" onClick={() => fileRef.current?.click()} className="flex min-h-[300px] w-full max-w-md flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/75 px-6 text-center transition hover:border-violet-400 hover:bg-violet-50/70">
                    <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><ImagePlus className="h-7 w-7" /></span>
                    <span className="text-sm font-black text-slate-800">تصویر پوستر را اینجا وارد کن</span>
                    <span className="mt-2 max-w-xs text-xs leading-6 text-slate-500">PNG، JPG یا WebP · حداکثر ۲۵ مگابایت</span>
                  </button>
                )}
              </div>

              <aside className="space-y-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                  <h4 className="text-xs font-black text-slate-900">راهنمای تشخیص</h4>
                  <div className="mt-3 space-y-2 text-[11px] text-slate-600">
                    <div className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm border-2 border-amber-400 bg-amber-200/70" />عنوان و زیرعنوان</div>
                    <div className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm border-2 border-sky-400 bg-sky-200/70" />کادرهای قابل جایگزینی با عکس</div>
                    <div className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm border-2 border-emerald-400 bg-emerald-200/70" />اطلاعات، تاریخ، مکان و فوتر</div>
                  </div>
                </div>
                {analysis && <div className="rounded-2xl border border-violet-200 bg-violet-50/80 p-3.5">
                  <div className="flex items-center justify-between gap-2"><h4 className="text-xs font-black text-violet-950">گزارش تحلیل</h4><span className="rounded-full bg-white px-2 py-1 text-[10px] font-black text-violet-800">{Math.round(analysis.confidence * 100)}٪ اطمینان</span></div>
                  <p className="mt-2 text-[11px] leading-6 text-violet-950/80">{analysis.summary}</p>
                  <p className="mt-1 text-[10px] text-violet-800">سبک: {analysis.mood}</p>
                  <div className="mt-3 flex items-center gap-2">
                    {[analysis.backgroundColor, analysis.primaryColor, analysis.secondaryColor, analysis.accentColor].map((color, index) => <span key={`${color}-${index}`} title={color} className="h-7 flex-1 rounded-lg border border-black/10 shadow-inner" style={{ backgroundColor: color }} />)}
                  </div>
                  <div className="mt-1 grid grid-cols-4 gap-1 text-center text-[8px] text-violet-800"><span>پس‌زمینه</span><span>اصلی</span><span>ثانویه</span><span>تأکید</span></div>
                </div>}
                {source && <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[10px] text-slate-500"><div className="truncate font-bold text-slate-800">{source.name}</div><div className="mt-1" dir="ltr">{source.width} × {source.height} px</div></div>}
              </aside>
            </div>

            {analysis && <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2"><div><h3 className="text-sm font-black text-slate-900">۲. یکی از چهار ترکیب‌بندی را انتخاب کن</h3><p className="mt-1 text-[10px] text-slate-500">با انتخاب هر گزینه، کادرها در پیش‌نمایش بالا جابه‌جا می‌شوند.</p></div><LayoutGrid className="h-5 w-5 text-violet-700" /></div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {alternatives.map((layout) => {
                  const active = selectedLayoutId === layout.id;
                  const accent = layout.id === 'faithful' ? '#64748b' : layout.id === 'hero' ? '#7c3aed' : layout.id === 'grid' ? '#0284c7' : '#059669';
                  return <button key={layout.id} type="button" onClick={() => setSelectedLayoutId(layout.id)} aria-pressed={active} className={`rounded-xl border p-3 text-right transition ${active ? 'border-violet-500 bg-violet-50 shadow-[0_6px_20px_rgba(109,40,217,.12)]' : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'}`}>
                    <div className="mb-2 flex items-center justify-between"><span className="text-xs font-black text-slate-900">{layout.name}</span>{active ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-700 text-white"><Check className="h-3 w-3" /></span> : <span className="h-5 w-5 rounded-full border border-slate-300 bg-white" />}</div>
                    <div className="mx-auto mb-2 flex h-[94px] w-[62px] flex-col gap-1 rounded-md border border-slate-300 bg-white p-1.5 shadow-sm" style={{ background: `linear-gradient(145deg,${analysis.backgroundColor},${analysis.primaryColor})` }}>
                      <div className="rounded-sm" style={{ height: layout.titleRect.height * .7, backgroundColor: analysis.accentColor, opacity: .9 }} />
                      <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${layout.photoRects.length > 1 ? 2 : 1}, minmax(0,1fr))` }}>{layout.photoRects.map((rect, index) => <div key={index} className="rounded-sm border border-white/70 bg-white/35" />)}</div>
                      {layout.additionalTextRegions.length > 0 && <div className="h-2 rounded-sm bg-white/30" />}
                    </div>
                    <p className="text-[10px] leading-5 text-slate-500">{layout.description}</p>
                    <span className="mt-2 inline-flex items-center gap-1 text-[9px] font-black" style={{ color: accent }}>{layout.photoRects.length} کادر عکس · {layout.additionalTextRegions.length} بخش اطلاعات <ChevronLeft className="h-3 w-3" /></span>
                  </button>;
                })}
              </div>
              {analysis.warnings.length > 0 && <div className="rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-5 text-amber-900">{analysis.warnings.join(' · ')}</div>}
            </section>}
          </div>

          <aside className="space-y-4 border-t border-slate-200 bg-white p-4 lg:border-r lg:border-t-0 lg:p-5">
            <div>
              <div className="mb-1 flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-700" /><h3 className="text-sm font-black text-slate-900">۳. ساخت قالب قابل‌ویرایش</h3></div>
              <p className="text-[11px] leading-6 text-slate-500">نتیجه، یک قالب تازه با ساختار و پالت استخراج‌شده است. تصویر پوستر مرجع به‌صورت پس‌زمینه ثابت استفاده نمی‌شود تا متن‌ها و عکس‌ها مستقل باقی بمانند.</p>
            </div>
            <div>
              <label htmlFor="engine-template-name" className="mb-1.5 block text-[11px] font-bold text-slate-700">نام قالب جدید</label>
              <input id="engine-template-name" value={templateName} onChange={(event) => setTemplateName(event.target.value)} maxLength={48} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100" />
            </div>
            {analysis && selectedLayout && <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <h4 className="text-xs font-black text-slate-800">خلاصه قالب انتخاب‌شده</h4>
              <div className="flex items-center justify-between text-[11px]"><span className="text-slate-500">ترکیب‌بندی</span><strong className="text-slate-900">{selectedLayout.name}</strong></div>
              <div className="flex items-center justify-between text-[11px]"><span className="text-slate-500">ابعاد مرجع</span><strong dir="ltr" className="text-slate-900">{source?.width} × {source?.height}</strong></div>
              <div className="flex items-center justify-between text-[11px]"><span className="text-slate-500">کادرهای عکس</span><strong className="text-slate-900">{selectedLayout.photoRects.length}</strong></div>
              <div className="flex items-center justify-between text-[11px]"><span className="text-slate-500">لایه‌های اطلاعاتی</span><strong className="text-slate-900">{selectedLayout.additionalTextRegions.length}</strong></div>
              <div className="mt-2 rounded-lg bg-white p-2.5 text-[10px] leading-5 text-slate-500">بعد از ساخت، می‌توانی هر متن و عکس را از پنل ویرایشگر تغییر بدهی، کادرها را جابه‌جا کنی و پروژه را ذخیره کنی.</div>
            </div>}
            <button type="button" onClick={handleCreate} disabled={!analysis || !selectedLayout || !source} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-violet-700 to-indigo-700 px-4 text-xs font-black text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-45"><ArrowDownToLine className="h-4 w-4" />ساخت قالب و ورود به استودیو</button>
            <button type="button" onClick={() => { setAnalysis(null); setError(null); }} disabled={!analysis && !source} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40"><RefreshCw className="h-3.5 w-3.5" />شروع تحلیل جدید</button>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-[10px] leading-5 text-slate-500"><strong className="text-slate-700">نکته فنی:</strong> هوش مصنوعی جایگاه‌های احتمالی را پیشنهاد می‌دهد؛ نتیجه قبل از ساخت قابل مشاهده است و بعد از ورود به استودیو هم تمام بخش‌ها قابل اصلاح هستند.</div>
          </aside>
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5 sm:px-6">
          <span className="text-[9px] font-medium text-slate-400">SMART RECONSTRUCTION · LAYOUT VARIATIONS · EDITABLE LAYERS</span>
          <button type="button" onClick={handleClose} className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:bg-slate-100">بستن</button>
        </footer>
      </section>
    </div>
  );
}
