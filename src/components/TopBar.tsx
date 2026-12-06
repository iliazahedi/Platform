import {
  Download,
  FolderOpen,
  HelpCircle,
  Layers3,
  Sparkles,
} from 'lucide-react';
import type { ExportFormat, ImageResolution } from '../utils/posterConfig';

export type WorkspaceView = 'studio' | 'ai-studio' | 'gallery';

interface TopBarProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  resolution: ImageResolution;
  exportFormat?: ExportFormat;
  isExporting: boolean;
  onExportPng: () => void;
  onOpenProjects: () => void;
  onOpenShortcuts: () => void;
}

export function TopBar({
  activeView,
  onChangeView,
  resolution,
  exportFormat = 'png',
  isExporting,
  onExportPng,
  onOpenProjects,
  onOpenShortcuts,
}: TopBarProps) {
  const navItems: Array<{ id: WorkspaceView; label: string; icon: typeof Layers3 }> = [
    { id: 'studio', label: 'استودیو طراحی', icon: Layers3 },
    { id: 'ai-studio', label: 'هوش مصنوعی', icon: Sparkles },
    { id: 'gallery', label: 'کتابخانه تصاویر', icon: FolderOpen },
  ];
  const formatLabel = exportFormat === 'jpeg' ? 'JPG' : exportFormat.toUpperCase();

  return (
    <header className="studio-topbar sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onChangeView('studio')}
          className="group flex min-w-0 items-center gap-3 rounded-xl text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          aria-label="رفتن به استودیو طراحی"
        >
          <span className="brand-mark relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-950 text-white shadow-lg shadow-blue-950/15">
            <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(96,165,250,.9),transparent_52%)]" />
            <Layers3 className="relative h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-black tracking-tight text-slate-950 sm:text-base">استودیو پوستر</span>
            <span className="mt-0.5 hidden text-[9px] font-bold tracking-[.18em] text-slate-400 sm:block">CREATIVE WORKSPACE <span className="text-blue-600">/</span> ICPC EDITION</span>
          </span>
        </button>

        <nav aria-label="بخش‌های اصلی" className="hidden items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-500 hover:bg-white/70 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="راهنمای میانبرها"
            title="میانبرهای صفحه‌کلید"
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:inline-flex"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenProjects}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:h-10 sm:px-3 sm:text-xs"
          >
            <FolderOpen className="h-4 w-4" />
            <span className="hidden sm:inline">پروژه‌های من</span>
          </button>
          <button
            type="button"
            onClick={onExportPng}
            disabled={isExporting}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-700 px-3 text-[11px] font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:opacity-60 sm:h-10 sm:gap-2 sm:px-4 sm:text-xs"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{isExporting ? 'در حال خروجی...' : <><span className="hidden sm:inline">دانلود پوستر </span><span dir="ltr">{resolution} · {formatLabel}</span></>}</span>
          </button>
        </div>
      </div>

      <nav aria-label="منوی موبایل" className="flex items-center justify-around border-t border-slate-100/80 px-2 py-1.5 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[10px] font-bold transition ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Icon className="h-3.5 w-3.5" />{item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
