import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  ImagePlus,
  Maximize2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { LabPhoto } from '../utils/posterConfig';

interface WorkshopGalleryViewProps {
  labPhotos: LabPhoto[];
  currentHeroSrc: string;
  onSelectHero: (src: string) => void;
  onEditPhoto: (photoId: string) => void;
  onRevertPhoto: (photoId: string) => void;
  onInspectPhoto: (src: string) => void;
  onAddPhotos: (items: Array<{ dataUrl: string; title: string }>) => void;
  onReplacePhoto: (photoId: string, dataUrl: string) => void;
  onDeletePhoto: (photoId: string) => void;
  onClearAllPhotos: () => void;
  onRestoreDefaultPhotos: () => void;
}

function readMultipleImageFiles(
  files: FileList,
): Promise<Array<{ dataUrl: string; title: string }>> {
  return Promise.all(
    Array.from(files).map(
      (file, idx) =>
        new Promise<{ dataUrl: string; title: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              const title = file.name.replace(/\.[^.]+$/, '').trim() || `عکس جدید ${idx + 1}`;
              resolve({ dataUrl: reader.result, title });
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

export function WorkshopGalleryView({
  labPhotos,
  currentHeroSrc,
  onSelectHero,
  onEditPhoto,
  onRevertPhoto,
  onInspectPhoto,
  onAddPhotos,
  onReplacePhoto,
  onDeletePhoto,
  onClearAllPhotos,
  onRestoreDefaultPhotos,
}: WorkshopGalleryViewProps) {
  const addInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingPhotoId, setReplacingPhotoId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'edited' | 'original'>('all');

  const visiblePhotos = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    return labPhotos.filter((photo) => {
      const matchesQuery = !query || `${photo.title} ${photo.caption ?? ''}`.toLocaleLowerCase().includes(query);
      const isEdited = Boolean(photo.originalSrc && photo.src !== photo.originalSrc);
      const matchesFilter = filterMode === 'all' || (filterMode === 'edited' ? isEdited : !isEdited);
      return matchesQuery && matchesFilter;
    });
  }, [labPhotos, searchQuery, filterMode]);

  const handleAddFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    try {
      const items = await readMultipleImageFiles(e.target.files);
      if (items.length > 0) onAddPhotos(items);
    } finally {
      e.target.value = '';
    }
  };

  const handleReplaceFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingPhotoId;
    e.target.value = '';
    setReplacingPhotoId(null);
    if (!file || !targetId) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onReplacePhoto(targetId, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section
      aria-label="آلبوم عکس‌های کلاس رفع اشکال ICPC"
      className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            مدیریت تصاویر پوستر · {labPhotos.length} تصویر فعال در مجموعه
          </p>
          <h1
            className="mt-1 text-2xl font-black text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            آلبوم تصاویر کارگاه آمادگی ICPC
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            می‌توانید عکس‌های اولیه را حذف یا با فایل‌های جدید جایگزین کنید، عکس‌های تازه بیفزایید یا تصویر اصلی هر کارت را ویرایش کنید تا مستقیماً روی پوستر بیفتد.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => addInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-bold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>افزودن عکس‌های جدید</span>
          </button>
          {labPhotos.length > 0 && (
            <button
              type="button"
              onClick={onClearAllPhotos}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>پاک کردن همه عکس‌ها</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRestoreDefaultPhotos}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>بازگردانی عکس‌های اولیه</span>
          </button>
          <input
            ref={addInputRef}
            type="file"
            accept="image/*"
            multiple
            aria-label="آپلود چند عکس جدید در آلبوم"
            onChange={handleAddFiles}
            className="hidden"
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            aria-label="انتخاب فایل جایگزین برای عکس آلبوم"
            onChange={handleReplaceFile}
            className="hidden"
          />
        </div>
      </div>

      {labPhotos.length > 0 && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="جست‌وجو در نام و توضیحات تصاویر..."
              aria-label="جست‌وجوی تصاویر آلبوم"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-xs outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-1 text-[10px] font-bold text-slate-400"><SlidersHorizontal className="h-3.5 w-3.5" /> فیلتر</span>
            {([
              ['all', 'همه تصاویر'],
              ['edited', 'ویرایش‌شده'],
              ['original', 'نسخه اصلی'],
            ] as const).map(([value, label]) => (
              <button key={value} type="button" onClick={() => setFilterMode(value)} aria-pressed={filterMode === value} className={`h-8 rounded-lg px-3 text-[10px] font-bold transition ${filterMode === value ? 'bg-blue-700 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {label}
              </button>
            ))}
            <span className="mr-1 text-[10px] font-semibold text-slate-400">{visiblePhotos.length} از {labPhotos.length}</span>
          </div>
        </div>
      )}

      {labPhotos.length === 0 ? (
        <div className="mx-auto max-w-lg rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">
              مجموعه عکس‌ها خالی است
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              تمام عکس‌های اولیه پاک شده‌اند. می‌توانید یک یا چند عکس جدید از دستگاه خود بارگذاری کنید یا عکس‌های اولیه کارگاه را بازگردانید.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => addInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-xs font-bold text-white hover:bg-blue-800"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>آپلود عکس‌های جدید</span>
            </button>
            <button
              type="button"
              onClick={onRestoreDefaultPhotos}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>بازگردانی ۵ عکس اولیه</span>
            </button>
          </div>
        </div>
      ) : visiblePhotos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Search className="mx-auto mb-3 h-7 w-7 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">تصویری مطابق فیلتر پیدا نشد</p>
          <p className="mt-1 text-xs text-slate-400">عبارت جست‌وجو یا نوع فیلتر را تغییر دهید.</p>
          <button type="button" onClick={() => { setSearchQuery(''); setFilterMode('all'); }} className="mt-3 text-xs font-bold text-blue-700 hover:text-blue-900">پاک کردن فیلترها</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visiblePhotos.map((photo, idx) => {
            const isHero = currentHeroSrc === photo.src;
            const isEdited = Boolean(photo.originalSrc && photo.src !== photo.originalSrc);
            return (
              <article
                key={photo.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-900/5"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <img
                    src={photo.src}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  />
                  <button
                    type="button"
                    onClick={() => onInspectPhoto(photo.src)}
                    aria-label={`بزرگنمایی ${photo.title}`}
                    className="absolute top-3 left-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900/75 text-white hover:bg-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {isEdited && (
                    <span className="absolute top-3 right-3 rounded-md bg-blue-700 px-2 py-1 text-[10px] font-bold text-white shadow-sm">
                      ویرایش‌شده
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span dir="ltr" className="font-mono-code font-semibold text-slate-700">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>تصویر کارگاه ICPC</span>
                    </div>
                    <h2 className="mt-1.5 text-sm font-bold text-slate-900">{photo.title}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{photo.caption}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditPhoto(photo.id)}
                        className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>ویرایش عکس اصلی</span>
                      </button>
                      {isEdited && (
                        <button
                          type="button"
                          onClick={() => onRevertPhoto(photo.id)}
                          aria-label={`بازگشت به نسخه اولیه ${photo.title}`}
                          className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>اولیه</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplacingPhotoId(photo.id);
                          replaceInputRef.current?.click();
                        }}
                        aria-label={`جایگزینی ${photo.title} با عکس جدید`}
                        className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>جایگزینی با عکس جدید</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePhoto(photo.id)}
                        aria-label={`حذف ${photo.title}`}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>حذف</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectHero(photo.src)}
                      className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isHero
                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isHero && <Check className="h-4 w-4" aria-hidden="true" />}
                      <span>
                        {isHero ? 'در حال نمایش در پوستر' : 'انتخاب برای کادر فعال پوستر'}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
