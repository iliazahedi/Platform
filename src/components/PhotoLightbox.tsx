import { useEffect } from 'react';
import { X } from 'lucide-react';
import { UPLOADED_LAB_PHOTOS, type LabPhoto } from '../utils/posterConfig';

interface PhotoLightboxProps {
  photoSrc: string | null;
  labPhotos?: LabPhoto[];
  onClose: () => void;
}

export function PhotoLightbox({ photoSrc, labPhotos, onClose }: PhotoLightboxProps) {
  useEffect(() => {
    if (!photoSrc) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [photoSrc, onClose]);

  if (!photoSrc) return null;

  const list = labPhotos ?? UPLOADED_LAB_PHOTOS;
  const meta = list.find((p) => p.src === photoSrc || p.originalSrc === photoSrc);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="نمایش بزرگ تصویر کارگاه"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-xl border border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white truncate">
              {meta ? meta.title : 'تصویر پوستر ICPC'}
            </h3>
            {meta && <p className="text-xs text-slate-400 truncate mt-0.5">{meta.caption}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پیش‌نمایش تصویر"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-black flex items-center justify-center max-h-[78vh]">
          <img
            src={photoSrc}
            alt={meta ? meta.title : 'تصویر پوستر'}
            referrerPolicy="no-referrer"
            className="max-h-[78vh] w-auto object-contain"
          />
        </div>
      </div>
    </div>
  );
}
