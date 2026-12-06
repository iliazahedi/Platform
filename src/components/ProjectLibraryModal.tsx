import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Clock3,
  Copy,
  FileDown,
  FolderOpen,
  HardDriveDownload,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  listProjects,
  putProject,
  removeProject,
  type ProjectLibraryRecord,
} from '../utils/projectLibrary';

interface ProjectLibraryModalProps {
  isOpen: boolean;
  currentPayload: string;
  currentTemplateName: string;
  currentPhotoCount: number;
  currentPreviewSrc?: string;
  onClose: () => void;
  onLoadProject: (payload: string) => void;
}

function createThumbnail(src?: string): Promise<string | undefined> {
  if (!src) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      try {
        const maxSide = 220;
        const ratio = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
        const context = canvas.getContext('2d');
        if (!context) return resolve(undefined);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.66));
      } catch {
        // External images without CORS permission can still be stored in the project payload.
        resolve(undefined);
      }
    };
    image.onerror = () => resolve(undefined);
    image.src = src;
  });
}

function downloadProjectFile(project: ProjectLibraryRecord) {
  const blob = new Blob([project.payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${project.name.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'poster-project'}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'زمان نامشخص';
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function ProjectLibraryModal({
  isOpen,
  currentPayload,
  currentTemplateName,
  currentPhotoCount,
  currentPreviewSrc,
  onClose,
  onLoadProject,
}: ProjectLibraryModalProps) {
  const [projects, setProjects] = useState<ProjectLibraryRecord[]>([]);
  const [projectName, setProjectName] = useState('پروژه جدید');
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const visibleProjects = useMemo(() => {
    const query = searchText.trim().toLocaleLowerCase();
    if (!query) return projects;
    return projects.filter((project) => project.name.toLocaleLowerCase().includes(query));
  }, [projects, searchText]);

  const refreshProjects = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      setProjects(await listProjects());
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'دریافت کتابخانه پروژه‌ها ناموفق بود.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSuccessMessage(null);
      void refreshProjects();
    }
    // refreshProjects is intentionally invoked only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyAction) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, busyAction, onClose]);

  if (!isOpen) return null;

  const saveCurrentProject = async () => {
    const name = projectName.trim();
    if (!name) {
      setErrorMessage('برای پروژه یک نام وارد کنید.');
      return;
    }
    setBusyAction('save');
    setErrorMessage(null);
    setSuccessMessage(null);
    const now = new Date().toISOString();
    const record: ProjectLibraryRecord = {
      id: `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      createdAt: now,
      updatedAt: now,
      payload: currentPayload,
      templateName: currentTemplateName,
      photoCount: currentPhotoCount,
      previewSrc: await createThumbnail(currentPreviewSrc),
    };
    try {
      await putProject(record);
      setProjectName(`${name} - نسخه جدید`);
      setSuccessMessage(`«${name}» به کتابخانه پروژه‌ها اضافه شد.`);
      await refreshProjects();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'ذخیره پروژه ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const duplicateProject = async (project: ProjectLibraryRecord) => {
    setBusyAction(project.id);
    setErrorMessage(null);
    const now = new Date().toISOString();
    try {
      await putProject({
        ...project,
        id: `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: `${project.name} - کپی`,
        createdAt: now,
        updatedAt: now,
      });
      setSuccessMessage(`یک نسخه از «${project.name}» ساخته شد.`);
      await refreshProjects();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'کپی پروژه ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const deleteProject = async (project: ProjectLibraryRecord) => {
    if (!window.confirm(`پروژه «${project.name}» برای همیشه از کتابخانه حذف شود؟`)) return;
    setBusyAction(project.id);
    setErrorMessage(null);
    try {
      await removeProject(project.id);
      setProjects((previous) => previous.filter((item) => item.id !== project.id));
      setSuccessMessage(`«${project.name}» حذف شد.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'حذف پروژه ناموفق بود.');
    } finally {
      setBusyAction(null);
    }
  };

  const loadProject = (project: ProjectLibraryRecord) => {
    if (!window.confirm(`پروژه فعلی با «${project.name}» جایگزین شود؟ ابتدا پروژه فعلی را در کتابخانه ذخیره کنید.`)) return;
    onLoadProject(project.payload);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busyAction) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-library-title"
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-white/70 bg-[#f7f9fc] shadow-[0_32px_100px_rgba(2,6,23,.35)]"
        dir="rtl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <Archive className="h-5 w-5" />
            </div>
            <div>
              <h2 id="project-library-title" className="text-base font-black text-slate-950 sm:text-lg">کتابخانه پروژه‌ها</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">نسخه‌های مستقل طراحی را ذخیره، بازیابی و تکثیر کنید</p>
            </div>
          </div>
          <button onClick={onClose} type="button" aria-label="بستن" className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="h-fit rounded-2xl border border-blue-100 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Plus className="h-4 w-4 text-blue-700" /> ذخیره نسخه فعلی
            </div>
            <label htmlFor="library-project-name" className="mb-1.5 block text-xs font-semibold text-slate-600">نام پروژه</label>
            <input
              id="library-project-name"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void saveCurrentProject(); }}
              maxLength={64}
              placeholder="مثلاً پوستر رویداد پاییز"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
            />
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
              <div className="flex items-center justify-between px-3 py-2 text-[11px] text-slate-500"><span>قالب فعال</span><strong className="max-w-[165px] truncate text-slate-800">{currentTemplateName}</strong></div>
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500"><span>تصاویر استفاده‌شده</span><strong className="text-slate-800">{currentPhotoCount} تصویر</strong></div>
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500"><span>حجم محتوا</span><strong className="text-slate-800">ذخیره محلی مرورگر</strong></div>
            </div>
            <button
              type="button"
              onClick={() => void saveCurrentProject()}
              disabled={busyAction === 'save' || !projectName.trim()}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busyAction === 'save' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <HardDriveDownload className="h-4 w-4" />}
              ذخیره در کتابخانه
            </button>
            <p className="mt-3 text-[10px] leading-5 text-slate-400">تصاویر و تنظیمات پروژه در حافظه مرورگر ذخیره می‌شوند و به سرور ارسال نمی‌شوند.</p>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">پروژه‌های ذخیره‌شده <span className="mr-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">{projects.length}</span></h3>
                <p className="mt-1 text-[11px] text-slate-500">آخرین نسخه‌های ذخیره‌شده روی همین دستگاه</p>
              </div>
              <div className="relative w-full sm:max-w-[230px]">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="جست‌وجوی پروژه..." className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-9 pl-3 text-xs outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              </div>
            </div>

            {errorMessage && <div role="alert" className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{errorMessage}</div>}
            {successMessage && <div role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">{successMessage}</div>}

            {isLoading ? (
              <div className="flex min-h-64 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-sm text-slate-500"><LoaderCircle className="ml-2 h-5 w-5 animate-spin" />در حال خواندن کتابخانه...</div>
            ) : visibleProjects.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><FolderOpen className="h-6 w-6" /></div>
                <p className="text-sm font-bold text-slate-800">{projects.length ? 'پروژه‌ای با این نام پیدا نشد' : 'کتابخانه هنوز خالی است'}</p>
                <p className="mt-1 max-w-sm text-xs leading-6 text-slate-500">{projects.length ? 'عبارت جست‌وجو را تغییر دهید.' : 'اولین نسخه طراحی را از فرم کنار صفحه ذخیره کنید تا همیشه در دسترس باشد.'}</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-2">
                {visibleProjects.map((project) => (
                  <article key={project.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-900/5">
                    <div className="relative flex h-28 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_25%_20%,#dbeafe,transparent_40%),linear-gradient(135deg,#0f172a,#1e3a8a)]">
                      {project.previewSrc ? <img src={project.previewSrc} alt="" className="h-full w-full object-cover opacity-90" /> : <div className="flex h-16 w-12 items-center justify-center rounded-md border border-white/40 bg-white/10 text-white/70 shadow-xl"><ImageIcon className="h-6 w-6" /></div>}
                      <span className="absolute bottom-2 right-2 rounded-md bg-black/35 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur">{project.templateName}</span>
                    </div>
                    <div className="p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-extrabold text-slate-900" title={project.name}>{project.name}</h4>
                          <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><Clock3 className="h-3 w-3" />{formatDate(project.updatedAt)}</p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">{project.photoCount} عکس</span>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5">
                        <button type="button" onClick={() => loadProject(project)} className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-2 text-xs font-bold text-white transition hover:bg-blue-800"><FolderOpen className="h-3.5 w-3.5" />باز کردن</button>
                        <button type="button" onClick={() => void duplicateProject(project)} disabled={Boolean(busyAction)} title="ساخت کپی" aria-label={`کپی ${project.name}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40">{busyAction === project.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}</button>
                        <button type="button" onClick={() => downloadProjectFile(project)} title="دریافت فایل JSON" aria-label={`دریافت فایل ${project.name}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"><FileDown className="h-4 w-4" /></button>
                        <button type="button" onClick={() => void deleteProject(project)} disabled={Boolean(busyAction)} title="حذف پروژه" aria-label={`حذف ${project.name}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-3 text-[10px] text-slate-400 sm:px-7">
          <span>کتابخانه محلی · IndexedDB</span>
          <span>پیشنهاد: قبل از باز کردن پروژه دیگر، نسخه فعلی را ذخیره کنید.</span>
        </footer>
      </section>
    </div>
  );
}
