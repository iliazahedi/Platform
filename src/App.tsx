import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCopy,
  FolderOpen,
  Grid2x2,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Plus,
  Sun,
  Keyboard,
  Check,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
  WandSparkles,
} from 'lucide-react';
import { TopBar, type WorkspaceView } from './components/TopBar';
import { PosterCanvas } from './components/PosterCanvas';
import { PosterEditorPanel, type EditorTab } from './components/PosterEditorPanel';
import { WorkshopGalleryView } from './components/WorkshopGalleryView';
import { PhotoLightbox } from './components/PhotoLightbox';
import { PhotoSourceEditorModal } from './components/PhotoSourceEditorModal';
import { CustomTemplateModal } from './components/CustomTemplateModal';
import { ProjectLibraryModal } from './components/ProjectLibraryModal';
import { PosterDesignEngineModal } from './components/PosterDesignEngineModal';
import {
  applyAdjustmentsToAllSlots,
  clampOverlay,
  clampPhotoAdjustments,
  clampTextSettings,
  DEFAULT_CLASSIC_TRIPLE_SETTINGS,
  DEFAULT_PHOTO_ADJUSTMENTS,
  DEFAULT_POSTER_DATA,
  DEFAULT_TEXT_SETTINGS,
  DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS,
  getCustomTemplateDimensions,
  getExportDimensions,
  getExportMimeAndExtension,
  parseStudioProject,
  serializeStudioProject,
  swapPhotoSlots,
  UPLOADED_LAB_PHOTOS,
  type CustomPosterTemplate,
  type ExportFormat,
  type ImageResolution,
  type LabPhoto,
  type PosterData,
  type PosterOverlay,
  type PosterPhotoSlot,
  type PosterTemplateId,
} from './utils/posterConfig';
import { exportPosterImage } from './utils/posterExporter';
import {
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from './utils/posterHistory';

const STORAGE_KEY = 'icpc-poster-studio-v1';
const RESOLUTIONS: ImageResolution[] = ['1K', '2K', '4K'];
const EXPORT_FORMATS: Array<{ id: ExportFormat; label: string }> = [
  { id: 'png', label: 'PNG' },
  { id: 'jpeg', label: 'JPG' },
  { id: 'webp', label: 'WebP' },
];
const PREVIEW_ZOOMS = [0.5, 0.75, 1, 1.25, 1.5];
const QUICK_TEMPLATES: Array<{ id: PosterTemplateId; label: string }> = [
  { id: 'classic-triple-frames', label: '۳ کادر جدید' },
  { id: 'university-icpc', label: 'دانشگاهی ICPC' },
  { id: 'corporate-blue-gold', label: 'آبی و طلایی' },
  { id: 'editorial', label: 'آکادمیک' },
  { id: 'contest-dark', label: 'مسابقاتی تیره' },
  { id: 'swiss-grid', label: 'شبکه مهندسی' },
];

function loadInitialStudioState(): {
  posterData: PosterData;
  labPhotos: LabPhoto[];
  customTemplates: CustomPosterTemplate[];
} {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseStudioProject(saved);
        if (parsed.ok) {
          return {
            posterData: parsed.value.posterData,
            labPhotos: parsed.value.labPhotos,
            customTemplates: parsed.value.customTemplates,
          };
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return {
    labPhotos: UPLOADED_LAB_PHOTOS.map((p) => ({ ...p, originalSrc: p.src })),
    posterData: {
      ...DEFAULT_POSTER_DATA,
      photoSlots: DEFAULT_POSTER_DATA.photoSlots.map((slot) => ({
        ...slot,
        adjustments: { ...slot.adjustments },
      })),
      overlays: [],
      universityTemplate: { ...DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS },
      classicTripleTemplate: { ...DEFAULT_CLASSIC_TRIPLE_SETTINGS },
    },
    customTemplates: [],
  };
}

export default function App() {
  const [initialStudio] = useState(() => loadInitialStudioState());
  const [labPhotos, setLabPhotos] = useState<LabPhoto[]>(initialStudio.labPhotos);
  const [posterHistory, setPosterHistory] = useState(() =>
    createHistory<PosterData>(initialStudio.posterData),
  );
  const posterData = posterHistory.present;

  const setPosterData = (updater: PosterData | ((prev: PosterData) => PosterData)) => {
    setPosterHistory((prevHistory) => {
      const next =
        typeof updater === 'function' ? updater(prevHistory.present) : updater;
      return pushHistory(prevHistory, next);
    });
  };

  const [activeView, setActiveView] = useState<WorkspaceView>('studio');
  const [editorTab, setEditorTab] = useState<EditorTab>('design');
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [resolution, setResolution] = useState<ImageResolution>('2K');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [showGuides, setShowGuides] = useState(false);
  const [canvasZoom, setCanvasZoom] = useState<number>(1);
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [sourceEditorTarget, setSourceEditorTarget] = useState<
    { mode: 'slot'; slotIndex: number } | { mode: 'library'; photoId: string } | null
  >(null);
  const [customTemplates, setCustomTemplates] = useState<CustomPosterTemplate[]>(
    initialStudio.customTemplates,
  );
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [projectLibraryOpen, setProjectLibraryOpen] = useState(false);
  const [designEngineOpen, setDesignEngineOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [canvasFullscreen, setCanvasFullscreen] = useState(false);
  const [stageTheme, setStageTheme] = useState<'light' | 'dark' | 'grid'>('grid');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [autoSaveAvailable, setAutoSaveAvailable] = useState(true);
  const [editingCustomTemplate, setEditingCustomTemplate] =
    useState<CustomPosterTemplate | null>(null);
  const projectImportInputRef = useRef<HTMLInputElement | null>(null);

  const activeCustomTemplate = customTemplates.find((t) => t.id === posterData.template);

  useEffect(() => {
    try {
      const serialized = serializeStudioProject({
        posterData,
        labPhotos,
        customTemplates,
      });
      window.localStorage.setItem(STORAGE_KEY, serialized);
      setLastSavedAt(new Date());
      setAutoSaveAvailable(true);
    } catch {
      // IndexedDB project snapshots remain available even if localStorage is full.
      setLastSavedAt(null);
      setAutoSaveAvailable(false);
    }
  }, [posterData, labPhotos, customTemplates]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isTyping) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setProjectLibraryOpen(true);
        return;
      }
      if (e.key === 'Escape' && shortcutsOpen) {
        setShortcutsOpen(false);
        return;
      }
      if (e.key === 'Escape' && canvasFullscreen) {
        setCanvasFullscreen(false);
        return;
      }
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (e.key === '0') {
        setCanvasZoom(1);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          setPosterHistory((prev) => redoHistory(prev));
        } else {
          setPosterHistory((prev) => undoHistory(prev));
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        setPosterHistory((prev) => redoHistory(prev));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canvasFullscreen, shortcutsOpen]);

  const exportDims = activeCustomTemplate
    ? getCustomTemplateDimensions(
        resolution,
        activeCustomTemplate.naturalWidth,
        activeCustomTemplate.naturalHeight,
      )
    : getExportDimensions(
        resolution,
        posterData.template === 'corporate-blue-gold' ||
          posterData.template === 'classic-triple-frames'
          ? '2:3'
          : '3:4',
      );

  const handleChangeData = (patch: Partial<PosterData>) => {
    setPosterData((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateSlot = (index: number, patch: Partial<PosterPhotoSlot>) => {
    setPosterData((prev) => {
      const nextSlots = prev.photoSlots.map((slot, i) =>
        i === index ? { ...slot, ...patch } : slot,
      );
      return {
        ...prev,
        photoSlots: nextSlots,
        heroPhotoSrc: index === 0 && patch.src ? patch.src : prev.heroPhotoSrc,
      };
    });
  };

  const handleSwapSlots = (indexA: number, indexB: number) => {
    setPosterData((prev) => {
      const nextSlots = swapPhotoSlots(prev.photoSlots, indexA, indexB);
      return {
        ...prev,
        photoSlots: nextSlots,
        heroPhotoSrc: nextSlots[0]?.src ?? prev.heroPhotoSrc,
      };
    });
    setSelectedSlotIndex(indexB);
  };

  const handleApplyAdjustmentsToAll = (sourceIndex: number) => {
    setPosterData((prev) => ({
      ...prev,
      photoSlots: applyAdjustmentsToAllSlots(prev.photoSlots, sourceIndex),
    }));
    setExportFeedback({
      type: 'success',
      message: 'تنظیمات روشنایی، کنتراست و اشباع رنگ روی همه کادرها اعمال شد.',
    });
  };

  const handlePanSlot = (index: number, panX: number, panY: number) => {
    setPosterData((prev) => ({
      ...prev,
      photoSlots: prev.photoSlots.map((slot, i) =>
        i === index
          ? {
              ...slot,
              adjustments: clampPhotoAdjustments({
                ...slot.adjustments,
                panX,
                panY,
              }),
            }
          : slot,
      ),
    }));
  };

  const handleSelectSlotFromPoster = (index: number) => {
    setSelectedSlotIndex(index);
    setSelectedOverlayId(null);
    setEditorTab('design');
    setActiveView('studio');
  };

  const handleChangeSlotZoom = (index: number, nextZoom: number) => {
    setPosterData((prev) => ({
      ...prev,
      photoSlots: prev.photoSlots.map((slot, i) =>
        i === index
          ? {
              ...slot,
              adjustments: clampPhotoAdjustments({
                ...slot.adjustments,
                zoom: nextZoom,
              }),
            }
          : slot,
      ),
    }));
  };

  const handleAddOverlay = (overlay: PosterOverlay) => {
    setPosterData((prev) => ({
      ...prev,
      overlays: [...(prev.overlays ?? []), clampOverlay(overlay)],
    }));
    setSelectedOverlayId(overlay.id);
    setEditorTab('overlays');
  };

  const handleUpdateOverlay = (id: string, patch: Partial<PosterOverlay>) => {
    setPosterData((prev) => ({
      ...prev,
      overlays: (prev.overlays ?? []).map((ov) =>
        ov.id === id ? clampOverlay({ ...ov, ...patch, id: ov.id, type: ov.type }) : ov,
      ),
    }));
  };

  const handleRemoveOverlay = (id: string) => {
    setPosterData((prev) => ({
      ...prev,
      overlays: (prev.overlays ?? []).filter((ov) => ov.id !== id),
    }));
    if (selectedOverlayId === id) setSelectedOverlayId(null);
  };

  const handleMoveOverlayOrder = (id: string, direction: 'up' | 'down') => {
    setPosterData((prev) => {
      const list = [...(prev.overlays ?? [])];
      const idx = list.findIndex((o) => o.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= list.length) return prev;
      [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
      return { ...prev, overlays: list };
    });
  };

  const handleChangeView = (view: WorkspaceView) => {
    setActiveView(view);
    if (view === 'ai-studio') {
      setEditorTab('ai');
    } else if (view === 'studio' && editorTab === 'ai') {
      setEditorTab('design');
    }
  };

  const handleReset = () => {
    const defaultPhotos = UPLOADED_LAB_PHOTOS.map((p) => ({ ...p, originalSrc: p.src }));
    const defaultPoster: PosterData = {
      ...DEFAULT_POSTER_DATA,
      photoSlots: DEFAULT_POSTER_DATA.photoSlots.map((slot) => ({
        ...slot,
        adjustments: { ...slot.adjustments },
      })),
      textSettings: { ...DEFAULT_TEXT_SETTINGS },
      overlays: [],
      universityTemplate: { ...DEFAULT_UNIVERSITY_TEMPLATE_SETTINGS },
      classicTripleTemplate: { ...DEFAULT_CLASSIC_TRIPLE_SETTINGS },
    };
    setLabPhotos(defaultPhotos);
    setPosterHistory(createHistory(defaultPoster));
    setSelectedSlotIndex(0);
    setSelectedOverlayId(null);
    setExportFeedback(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleClearSlotPhoto = (slotIndex: number) => {
    setPosterData((prev) => ({
      ...prev,
      heroPhotoSrc: slotIndex === 0 ? '' : prev.heroPhotoSrc,
      photoSlots: prev.photoSlots.map((slot, i) =>
        i === slotIndex
          ? {
              ...slot,
              src: '',
              originalSrc: undefined,
              adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
            }
          : slot,
      ),
    }));
  };

  const handleDeleteLibraryPhoto = (photoId: string) => {
    const target = labPhotos.find((p) => p.id === photoId);
    if (!target) return;
    const matchSet = new Set<string>([target.src]);
    if (target.originalSrc) matchSet.add(target.originalSrc);

    setLabPhotos((prev) => prev.filter((p) => p.id !== photoId));
    setPosterData((prev) => {
      const nextSlots = prev.photoSlots.map((slot) => {
        const matches =
          matchSet.has(slot.src) ||
          (slot.originalSrc ? matchSet.has(slot.originalSrc) : false);
        return matches
          ? {
              ...slot,
              src: '',
              originalSrc: undefined,
              adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
            }
          : slot;
      });
      return {
        ...prev,
        heroPhotoSrc: matchSet.has(prev.heroPhotoSrc) ? nextSlots[0]?.src ?? '' : prev.heroPhotoSrc,
        galleryPhotoSrcs: prev.galleryPhotoSrcs.filter((s) => !matchSet.has(s)),
        photoSlots: nextSlots,
      };
    });
  };

  const handleClearAllPhotos = () => {
    setLabPhotos([]);
    setPosterData((prev) => ({
      ...prev,
      heroPhotoSrc: '',
      galleryPhotoSrcs: [],
      aiBackgroundUrl: null,
      photoSlots: prev.photoSlots.map((slot) => ({
        ...slot,
        src: '',
        originalSrc: undefined,
        adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
      })),
    }));
  };

  const handleRestoreDefaultPhotos = () => {
    setLabPhotos(UPLOADED_LAB_PHOTOS.map((p) => ({ ...p, originalSrc: p.src })));
    setPosterData((prev) => ({
      ...prev,
      heroPhotoSrc: DEFAULT_POSTER_DATA.heroPhotoSrc,
      galleryPhotoSrcs: [...DEFAULT_POSTER_DATA.galleryPhotoSrcs],
      photoSlots: DEFAULT_POSTER_DATA.photoSlots.map((slot) => ({
        ...slot,
        adjustments: { ...slot.adjustments },
      })),
    }));
  };

  const handleReplaceLibraryPhoto = (photoId: string, newDataUrl: string) => {
    const target = labPhotos.find((p) => p.id === photoId);
    if (!target) return;
    const matchSet = new Set<string>([target.src]);
    if (target.originalSrc) matchSet.add(target.originalSrc);

    setLabPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId ? { ...p, src: newDataUrl, originalSrc: newDataUrl } : p,
      ),
    );
    setPosterData((prev) => {
      let anyMatched = false;
      const nextSlots = prev.photoSlots.map((slot) => {
        const matches =
          matchSet.has(slot.src) ||
          (slot.originalSrc ? matchSet.has(slot.originalSrc) : false);
        if (!matches) return slot;
        anyMatched = true;
        return {
          ...slot,
          src: newDataUrl,
          originalSrc: newDataUrl,
          adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
        };
      });
      if (!anyMatched && nextSlots[selectedSlotIndex] && !nextSlots[selectedSlotIndex].src) {
        nextSlots[selectedSlotIndex] = {
          ...nextSlots[selectedSlotIndex],
          src: newDataUrl,
          originalSrc: newDataUrl,
          adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
        };
      }
      return {
        ...prev,
        heroPhotoSrc: matchSet.has(prev.heroPhotoSrc)
          ? newDataUrl
          : nextSlots[0]?.src || prev.heroPhotoSrc,
        galleryPhotoSrcs: prev.galleryPhotoSrcs.map((s) =>
          matchSet.has(s) ? newDataUrl : s,
        ),
        photoSlots: nextSlots,
      };
    });
  };

  const handleAddLibraryPhotos = (items: Array<{ dataUrl: string; title: string }>) => {
    if (items.length === 0) return;
    const timestamp = Date.now();
    const newPhotos: LabPhoto[] = items.map((item, idx) => ({
      id: `custom-photo-${timestamp}-${idx}`,
      src: item.dataUrl,
      originalSrc: item.dataUrl,
      title: item.title,
      caption: 'تصویر آپلودشده توسط کاربر',
    }));

    setLabPhotos((prev) => [...prev, ...newPhotos]);
    setPosterData((prev) => {
      const nextSlots = prev.photoSlots.map((s) => ({ ...s }));
      let cursor = 0;

      // Fill selected slot first if it is currently empty
      if (nextSlots[selectedSlotIndex] && !nextSlots[selectedSlotIndex].src && newPhotos[cursor]) {
        nextSlots[selectedSlotIndex] = {
          ...nextSlots[selectedSlotIndex],
          src: newPhotos[cursor].src,
          originalSrc: newPhotos[cursor].src,
          adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
        };
        cursor += 1;
      }

      // Fill any remaining empty slots in order
      for (let i = 0; i < nextSlots.length && cursor < newPhotos.length; i += 1) {
        if (!nextSlots[i].src) {
          nextSlots[i] = {
            ...nextSlots[i],
            src: newPhotos[cursor].src,
            originalSrc: newPhotos[cursor].src,
            adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
          };
          cursor += 1;
        }
      }

      // If all slots already had photos and user added photo(s), place the first one in active slot
      if (cursor === 0 && nextSlots[selectedSlotIndex]) {
        nextSlots[selectedSlotIndex] = {
          ...nextSlots[selectedSlotIndex],
          src: newPhotos[0].src,
          originalSrc: newPhotos[0].src,
          adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
        };
      }

      return {
        ...prev,
        heroPhotoSrc: prev.heroPhotoSrc || nextSlots[0]?.src || newPhotos[0].src,
        photoSlots: nextSlots,
      };
    });
  };

  const handleSaveCustomTemplate = (template: CustomPosterTemplate) => {
    setCustomTemplates((prev) => {
      const exists = prev.some((t) => t.id === template.id);
      return exists ? prev.map((t) => (t.id === template.id ? template : t)) : [...prev, template];
    });

    const generatedRegionLayers: PosterOverlay[] = (template.additionalTextRegions ?? []).map((region, index) =>
      clampOverlay({
        id: `${template.id}-region-${region.id || index}`,
        sourceTemplateId: template.id,
        type: 'text',
        x: region.x,
        y: region.y,
        width: region.width,
        opacity: 100,
        rotation: 0,
        text: region.text || region.label,
        label: region.label,
        fontFamily: 'vazirmatn',
        fontSize: region.fontSize,
        fontWeight: 700,
        textAlign: region.textAlign ?? 'center',
        color: region.color,
        bgColor: region.bgColor,
        borderColor: 'transparent',
        radius: region.radius,
        padding: 8,
        lineHeight: 1.3,
        shadow: false,
      }),
    );

    setPosterData((prev) => ({
      ...prev,
      template: template.id,
      textSettings: template.styleProfile
        ? clampTextSettings({ ...prev.textSettings, ...template.styleProfile })
        : prev.textSettings,
      overlays: [
        ...(prev.overlays ?? []).filter((layer) => layer.sourceTemplateId !== template.id),
        ...generatedRegionLayers,
      ],
    }));
    setSelectedOverlayId(generatedRegionLayers[0]?.id ?? null);
    setEditorTab(generatedRegionLayers.length > 0 ? 'overlays' : 'content');
    setTemplateModalOpen(false);
    setEditingCustomTemplate(null);
  };

  const handleDeleteCustomTemplate = (templateId: string) => {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== templateId));
    setPosterData((prev) =>
      prev.template === templateId ? { ...prev, template: 'corporate-blue-gold' } : prev,
    );
  };

  const replacePhotoReferences = (
    matchSrcs: Set<string>,
    nextSrc: string,
    resetSlotAdjustments = true,
  ) => {
    setLabPhotos((prev) =>
      prev.map((photo) =>
        matchSrcs.has(photo.src) || (photo.originalSrc && matchSrcs.has(photo.originalSrc))
          ? { ...photo, src: nextSrc }
          : photo,
      ),
    );
    setPosterData((prev) => ({
      ...prev,
      heroPhotoSrc: matchSrcs.has(prev.heroPhotoSrc) ? nextSrc : prev.heroPhotoSrc,
      galleryPhotoSrcs: prev.galleryPhotoSrcs.map((s) => (matchSrcs.has(s) ? nextSrc : s)),
      photoSlots: prev.photoSlots.map((slot) => {
        const matches =
          matchSrcs.has(slot.src) || (slot.originalSrc && matchSrcs.has(slot.originalSrc));
        if (!matches) return slot;
        return {
          ...slot,
          src: nextSrc,
          adjustments: resetSlotAdjustments
            ? { ...DEFAULT_PHOTO_ADJUSTMENTS }
            : slot.adjustments,
        };
      }),
    }));
  };

  const handleApplyEditedPhoto = (editedDataUrl: string, replaceGlobalSource: boolean) => {
    if (!sourceEditorTarget) return;

    if (sourceEditorTarget.mode === 'library') {
      const targetPhoto = labPhotos.find((p) => p.id === sourceEditorTarget.photoId);
      if (targetPhoto) {
        const matchSet = new Set<string>([targetPhoto.src]);
        if (targetPhoto.originalSrc) matchSet.add(targetPhoto.originalSrc);
        replacePhotoReferences(matchSet, editedDataUrl, true);
      }
      setSourceEditorTarget(null);
      return;
    }

    const slot = posterData.photoSlots[sourceEditorTarget.slotIndex];
    if (!slot) {
      setSourceEditorTarget(null);
      return;
    }

    const matchingLibrary = labPhotos.find(
      (p) =>
        p.src === slot.src ||
        (slot.originalSrc && (p.src === slot.originalSrc || p.originalSrc === slot.originalSrc)),
    );

    if (replaceGlobalSource && matchingLibrary) {
      const matchSet = new Set<string>([slot.src, matchingLibrary.src]);
      if (slot.originalSrc) matchSet.add(slot.originalSrc);
      if (matchingLibrary.originalSrc) matchSet.add(matchingLibrary.originalSrc);
      replacePhotoReferences(matchSet, editedDataUrl, true);
    } else {
      handleUpdateSlot(sourceEditorTarget.slotIndex, {
        src: editedDataUrl,
        originalSrc: slot.originalSrc || slot.src,
        adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
      });
    }
    setSourceEditorTarget(null);
  };

  const handleRevertSlotSource = (slotIndex: number) => {
    const slot = posterData.photoSlots[slotIndex];
    if (!slot?.originalSrc) return;
    handleUpdateSlot(slotIndex, {
      src: slot.originalSrc,
      adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
    });
  };

  const handleRevertLibraryPhoto = (photoId: string) => {
    const photo = labPhotos.find((p) => p.id === photoId);
    if (!photo?.originalSrc) return;
    replacePhotoReferences(new Set([photo.src, photo.originalSrc]), photo.originalSrc, true);
  };

  const activeEditorMeta = (() => {
    if (!sourceEditorTarget) return null;
    if (sourceEditorTarget.mode === 'library') {
      const photo = labPhotos.find((p) => p.id === sourceEditorTarget.photoId);
      if (!photo) return null;
      return {
        src: photo.src,
        originalSrc: photo.originalSrc,
        title: photo.title,
        isLibraryPhoto: true,
        onRevert: () => {
          handleRevertLibraryPhoto(photo.id);
          setSourceEditorTarget(null);
        },
      };
    }
    const slot = posterData.photoSlots[sourceEditorTarget.slotIndex];
    if (!slot) return null;
    const isLib = labPhotos.some(
      (p) =>
        p.src === slot.src ||
        (slot.originalSrc && (p.src === slot.originalSrc || p.originalSrc === slot.originalSrc)),
    );
    return {
      src: slot.src,
      originalSrc: slot.originalSrc,
      title: slot.label,
      isLibraryPhoto: isLib,
      onRevert: () => {
        if (isLib && slot.originalSrc) {
          replacePhotoReferences(new Set([slot.src, slot.originalSrc]), slot.originalSrc, true);
        } else {
          handleRevertSlotSource(sourceEditorTarget.slotIndex);
        }
        setSourceEditorTarget(null);
      },
    };
  })();

  const handleExportImage = async () => {
    setIsExporting(true);
    setExportFeedback(null);
    try {
      const result = await exportPosterImage(
        posterData,
        resolution,
        activeCustomTemplate,
        exportFormat,
      );
      const { extension } = getExportMimeAndExtension(exportFormat);
      const link = document.createElement('a');
      link.href = result.dataUrl;
      link.download = `icpc-debugging-poster-${resolution}.${extension}`;
      link.click();
      setExportFeedback({
        type: 'success',
        message: `پوستر با کیفیت ${resolution} (${result.width}×${result.height}) با فرمت ${extension.toUpperCase()} آماده و دانلود شد.`,
      });
    } catch {
      setExportFeedback({
        type: 'error',
        message: 'تولید فایل خروجی با مشکل روبه‌رو شد. لطفاً دوباره امتحان کنید.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyToClipboard = async () => {
    setIsExporting(true);
    setExportFeedback(null);
    try {
      const result = await exportPosterImage(
        posterData,
        resolution,
        activeCustomTemplate,
        'png',
      );
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        throw new Error('Clipboard API unsupported');
      }
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': result.blob }),
      ]);
      setExportFeedback({
        type: 'success',
        message: 'تصویر پوستر با موفقیت در کلیپ‌بورد کپی شد و آماده پیست است.',
      });
    } catch {
      setExportFeedback({
        type: 'error',
        message: 'مرورگر اجازه کپی مستقیم تصویر را نداد؛ از دکمه دانلود پوستر استفاده کنید.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportProjectFile = () => {
    const json = serializeStudioProject({
      posterData,
      labPhotos,
      customTemplates,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'icpc-poster-project.json';
    link.click();
    URL.revokeObjectURL(url);
    setExportFeedback({
      type: 'success',
      message: 'فایل پروژه استودیو (شامل عکس‌ها، لایه‌ها و قالب‌ها) ذخیره شد.',
    });
  };

  const handleImportProjectFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const parsed = parseStudioProject(reader.result);
      if (parsed.ok === false) {
        setExportFeedback({ type: 'error', message: parsed.error });
        return;
      }
      setLabPhotos(parsed.value.labPhotos);
      setCustomTemplates(parsed.value.customTemplates);
      setPosterHistory(createHistory(parsed.value.posterData));
      setSelectedSlotIndex(0);
      setSelectedOverlayId(null);
      setExportFeedback({
        type: 'success',
        message: 'پروژه با موفقیت بارگذاری شد.',
      });
    };
    reader.readAsText(file);
  };

  const handleLoadLibraryProject = (serialized: string) => {
    const parsed = parseStudioProject(serialized);
    if (parsed.ok === false) {
      setExportFeedback({ type: 'error', message: parsed.error });
      return;
    }
    setLabPhotos(parsed.value.labPhotos);
    setCustomTemplates(parsed.value.customTemplates);
    setPosterHistory(createHistory(parsed.value.posterData));
    setSelectedSlotIndex(0);
    setSelectedOverlayId(null);
    setActiveView('studio');
    setEditorTab('design');
    setExportFeedback({ type: 'success', message: 'پروژه از کتابخانه با موفقیت باز شد.' });
  };

  const activeTemplateLabel =
    activeCustomTemplate?.name ??
    QUICK_TEMPLATES.find((template) => template.id === posterData.template)?.label ??
    'قالب سفارشی';
  const usedPhotoCount = posterData.photoSlots.filter((slot) => Boolean(slot.src)).length;

  return (
    <div id="top" className="studio-app min-h-screen flex flex-col text-slate-900">
      <TopBar
        activeView={activeView}
        onChangeView={handleChangeView}
        resolution={resolution}
        exportFormat={exportFormat}
        isExporting={isExporting}
        onExportPng={handleExportImage}
        onOpenProjects={() => setProjectLibraryOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'gallery' ? (
          <WorkshopGalleryView
            labPhotos={labPhotos}
            currentHeroSrc={posterData.photoSlots[selectedSlotIndex]?.src || posterData.heroPhotoSrc}
            onSelectHero={(src) => {
              const matched = labPhotos.find((p) => p.src === src);
              handleUpdateSlot(selectedSlotIndex, {
                src,
                originalSrc: matched?.originalSrc || src,
                adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
              });
              setActiveView('studio');
              setEditorTab('design');
            }}
            onEditPhoto={(photoId) => setSourceEditorTarget({ mode: 'library', photoId })}
            onRevertPhoto={handleRevertLibraryPhoto}
            onInspectPhoto={(src) => setLightboxPhoto(src)}
            onAddPhotos={handleAddLibraryPhotos}
            onReplacePhoto={handleReplaceLibraryPhoto}
            onDeletePhoto={handleDeleteLibraryPhoto}
            onClearAllPhotos={handleClearAllPhotos}
            onRestoreDefaultPhotos={handleRestoreDefaultPhotos}
          />
        ) : (
          <div className={`mx-auto flex max-w-[1560px] flex-col items-start gap-5 px-3 py-5 sm:px-6 lg:flex-row lg:gap-6 lg:px-8 ${canvasFullscreen ? 'min-h-screen' : ''}`}>
            {/* Inspector / Controls Panel */}
            {!canvasFullscreen && <PosterEditorPanel
              data={posterData}
              labPhotos={labPhotos}
              customTemplates={customTemplates}
              activeTab={editorTab}
              onChangeTab={(tab) => {
                setEditorTab(tab);
                setActiveView(tab === 'ai' ? 'ai-studio' : 'studio');
              }}
              onChangeData={handleChangeData}
              selectedSlotIndex={selectedSlotIndex}
              onSelectSlot={setSelectedSlotIndex}
              onUpdateSlot={handleUpdateSlot}
              onSwapSlots={handleSwapSlots}
              onApplyAdjustmentsToAll={handleApplyAdjustmentsToAll}
              onClearSlotPhoto={handleClearSlotPhoto}
              onAddLibraryPhotos={handleAddLibraryPhotos}
              onReplaceLibraryPhoto={handleReplaceLibraryPhoto}
              onDeleteLibraryPhoto={handleDeleteLibraryPhoto}
              onClearAllPhotos={handleClearAllPhotos}
              onRestoreDefaultPhotos={handleRestoreDefaultPhotos}
              selectedOverlayId={selectedOverlayId}
              onSelectOverlay={setSelectedOverlayId}
              onAddOverlay={handleAddOverlay}
              onUpdateOverlay={handleUpdateOverlay}
              onRemoveOverlay={handleRemoveOverlay}
              onMoveOverlayOrder={handleMoveOverlayOrder}
              resolution={resolution}
              onChangeResolution={setResolution}
              onInspectPhoto={(src) => setLightboxPhoto(src)}
              onOpenSourceEditor={(slotIndex) =>
                setSourceEditorTarget({ mode: 'slot', slotIndex })
              }
              onRevertSlotSource={handleRevertSlotSource}
              onOpenAddTemplate={() => {
                setEditingCustomTemplate(null);
                setTemplateModalOpen(true);
              }}
              onEditCustomTemplate={(tpl) => {
                setEditingCustomTemplate(tpl);
                setTemplateModalOpen(true);
              }}
              onDeleteCustomTemplate={handleDeleteCustomTemplate}
            />}

            {/* Poster Preview Stage */}
            <section
              aria-label="محیط پیش‌نمایش و خروجی پوستر"
              className={`flex-1 w-full flex flex-col items-center ${canvasFullscreen ? 'fixed inset-0 z-[70] overflow-y-auto bg-[#e9edf5] px-3 py-4 sm:px-6 sm:py-6' : 'min-w-0'}`}
            >
              {/* Workspace Toolbar */}
              <div className={`mb-3 flex w-full ${canvasFullscreen ? 'max-w-[1040px]' : 'max-w-[760px]'} flex-col gap-3 rounded-2xl border border-white/80 bg-white/95 px-3 py-3 shadow-[0_12px_40px_rgba(15,23,42,.07)] backdrop-blur sm:px-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-blue-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,.12)]" /> WORKSPACE <span className="text-slate-300">/</span> طراحی پوستر</div>
                    <div className="mt-1 truncate text-sm font-black text-slate-900">{activeTemplateLabel} <span className="mr-1 text-[10px] font-medium text-slate-400">· {usedPhotoCount} عکس · {(posterData.overlays ?? []).length} لایه</span></div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10px] font-bold ${autoSaveAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`} title={lastSavedAt ? `آخرین ذخیره خودکار: ${lastSavedAt.toLocaleTimeString('fa-IR')}` : 'وضعیت ذخیره‌سازی محلی'}>{autoSaveAvailable ? <Check className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}{autoSaveAvailable ? 'ذخیره خودکار' : 'حافظه مرورگر پر است'}</span>
                    <button type="button" onClick={() => setProjectLibraryOpen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50 px-2.5 text-[10px] font-bold text-blue-700 transition hover:bg-blue-100"><Save className="h-3.5 w-3.5" />ذخیره نسخه</button>
                    <button type="button" onClick={() => setDesignEngineOpen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-2.5 text-[10px] font-black text-violet-800 transition hover:bg-violet-100"><WandSparkles className="h-3.5 w-3.5" />موتور طراحی</button>
                    <button type="button" onClick={() => setCanvasFullscreen((value) => !value)} aria-label={canvasFullscreen ? 'خروج از حالت تمام صفحه' : 'نمایش تمام صفحه'} title={canvasFullscreen ? 'خروج از حالت تمام صفحه (Esc)' : 'پیش‌نمایش تمام صفحه'} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">{canvasFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label="تغییر سریع قالب پوستر"
                    className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
                  >
                    {QUICK_TEMPLATES.map((tpl) => {
                      const active = posterData.template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleChangeData({ template: tpl.id })}
                          className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white text-slate-900 shadow-sm font-semibold'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tpl.label}
                        </button>
                      );
                    })}
                    {customTemplates.map((tpl) => {
                      const active = posterData.template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleChangeData({ template: tpl.id })}
                          className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white text-blue-700 shadow-sm font-bold'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tpl.name}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCustomTemplate(null);
                        setTemplateModalOpen(true);
                      }}
                      aria-label="افزودن قالب جدید از نوار ابزار"
                      className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-700 px-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>قالب جدید</span>
                    </button>
                  </div>

                  {/* Undo / Redo */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPosterHistory((prev) => undoHistory(prev))}
                      disabled={posterHistory.past.length === 0}
                      aria-label="بازگردانی (Undo)"
                      title="بازگردانی (Ctrl+Z)"
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>بازگردانی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPosterHistory((prev) => redoHistory(prev))}
                      disabled={posterHistory.future.length === 0}
                      aria-label="انجام دوباره (Redo)"
                      title="انجام دوباره (Ctrl+Y)"
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
                    >
                      <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>دوباره</span>
                    </button>
                  </div>
                </div>

                {/* Pro Export, Format, Guides, Zoom & Project Persistence Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div
                      role="group"
                      aria-label="انتخاب ابعاد خروجی تصویر"
                      className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
                    >
                      {RESOLUTIONS.map((size) => {
                        const active = resolution === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setResolution(size)}
                            className={`h-7 rounded-md px-2 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-blue-700 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      role="group"
                      aria-label="انتخاب فرمت خروجی"
                      className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
                    >
                      {EXPORT_FORMATS.map((fmt) => {
                        const active = exportFormat === fmt.id;
                        return (
                          <button
                            key={fmt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setExportFormat(fmt.id)}
                            className={`h-7 rounded-md px-2 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        );
                      })}
                    </div>

                    <span
                      dir="ltr"
                      className="hidden sm:inline font-mono-code text-[11px] text-slate-500 tabular-nums"
                    >
                      {exportDims.width}×{exportDims.height}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <div role="group" aria-label="پس‌زمینه محیط کار" className="hidden sm:flex items-center gap-0.5 rounded-md bg-slate-100 p-0.5">
                      <button type="button" onClick={() => setStageTheme('light')} aria-pressed={stageTheme === 'light'} title="پس‌زمینه روشن" className={`flex h-6 w-7 items-center justify-center rounded ${stageTheme === 'light' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}><Sun className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => setStageTheme('dark')} aria-pressed={stageTheme === 'dark'} title="پس‌زمینه تیره" className={`flex h-6 w-7 items-center justify-center rounded ${stageTheme === 'dark' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}><Moon className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => setStageTheme('grid')} aria-pressed={stageTheme === 'grid'} title="پس‌زمینه شبکه‌ای" className={`flex h-6 w-7 items-center justify-center rounded ${stageTheme === 'grid' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}><Monitor className="h-3.5 w-3.5" /></button>
                    </div>
                    <button
                      type="button"
                      aria-pressed={showGuides}
                      onClick={() => setShowGuides((v) => !v)}
                      title="خطوط راهنمای تراز"
                      className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap ${
                        showGuides
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>راهنما</span>
                    </button>

                    <div
                      role="group"
                      aria-label="بزرگنمایی پیش‌نمایش"
                      className="hidden sm:flex items-center gap-0.5 rounded-md bg-slate-100 p-0.5"
                    >
                      {PREVIEW_ZOOMS.map((z) => (
                        <button
                          key={z}
                          type="button"
                          dir="ltr"
                          aria-pressed={canvasZoom === z}
                          onClick={() => setCanvasZoom(z)}
                          className={`h-6 rounded px-1.5 font-mono-code text-[10px] font-bold tabular-nums ${
                            canvasZoom === z
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {Math.round(z * 100)}%
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyToClipboard}
                      disabled={isExporting}
                      aria-label="کپی تصویر در کلیپ‌بورد"
                      title="کپی مستقیم تصویر پوستر در کلیپ‌بورد"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                    >
                      <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>کپی</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportProjectFile}
                      aria-label="ذخیره فایل پروژه"
                      title="ذخیره فایل پروژه JSON"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>ذخیره پروژه</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => projectImportInputRef.current?.click()}
                      aria-label="بارگذاری فایل پروژه"
                      title="باز کردن فایل پروژه JSON"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>باز کردن</span>
                    </button>
                    <input
                      ref={projectImportInputRef}
                      type="file"
                      accept="application/json,.json"
                      aria-label="انتخاب فایل پروژه JSON"
                      onChange={handleImportProjectFile}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={handleReset}
                      aria-label="بازنشانی متن و تنظیمات پوستر"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>بازنشانی</span>
                    </button>
                  </div>
                </div>
              </div>

              {exportFeedback && (
                <div
                  role="status"
                  className={`mb-3 flex w-full ${canvasFullscreen ? 'max-w-[1040px]' : 'max-w-[760px]'} items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    exportFeedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-red-200 bg-red-50 text-red-900'
                  }`}
                >
                  {exportFeedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  )}
                  <span>{exportFeedback.message}</span>
                </div>
              )}

              <div className={`canvas-stage w-full flex justify-center overflow-hidden rounded-[28px] border p-5 pb-8 sm:p-8 ${canvasFullscreen ? 'max-w-[1040px] min-h-[72vh]' : 'max-w-[760px] min-h-[520px]'} ${stageTheme === 'dark' ? 'canvas-stage-dark border-slate-700' : stageTheme === 'light' ? 'canvas-stage-light border-slate-200' : 'canvas-stage-grid border-slate-200'}`}>
                <PosterCanvas
                  data={posterData}
                  customTemplate={activeCustomTemplate}
                  selectedSlotIndex={selectedSlotIndex}
                  selectedOverlayId={selectedOverlayId}
                  showGuides={showGuides}
                  canvasZoom={canvasZoom}
                  onSelectSlot={handleSelectSlotFromPoster}
                  onSelectTextSection={() => {
                    setEditorTab('content');
                    setActiveView('studio');
                  }}
                  onChangeSlotZoom={handleChangeSlotZoom}
                  onPanSlot={handlePanSlot}
                  onEditSlotSource={(slotIndex) =>
                    setSourceEditorTarget({ mode: 'slot', slotIndex })
                  }
                  onSelectOverlay={(id) => {
                    setSelectedOverlayId(id);
                    if (id) {
                      setEditorTab('overlays');
                      setActiveView('studio');
                    }
                  }}
                  onUpdateOverlay={handleUpdateOverlay}
                  onInspectPhoto={(src) => setLightboxPhoto(src)}
                />
              </div>
            </section>
          </div>
        )}
      </main>

      <PhotoLightbox
        photoSrc={lightboxPhoto}
        labPhotos={labPhotos}
        onClose={() => setLightboxPhoto(null)}
      />

      <PhotoSourceEditorModal
        isOpen={Boolean(activeEditorMeta)}
        src={activeEditorMeta?.src ?? null}
        originalSrc={activeEditorMeta?.originalSrc}
        title={activeEditorMeta?.title ?? ''}
        isLibraryPhoto={activeEditorMeta?.isLibraryPhoto ?? false}
        onClose={() => setSourceEditorTarget(null)}
        onApply={handleApplyEditedPhoto}
        onRevertToOriginal={activeEditorMeta?.onRevert}
      />

      <CustomTemplateModal
        isOpen={templateModalOpen}
        editingTemplate={editingCustomTemplate}
        onClose={() => {
          setTemplateModalOpen(false);
          setEditingCustomTemplate(null);
        }}
        onSave={handleSaveCustomTemplate}
      />

      <PosterDesignEngineModal
        isOpen={designEngineOpen}
        onClose={() => setDesignEngineOpen(false)}
        onCreateTemplate={handleSaveCustomTemplate}
      />

      <ProjectLibraryModal
        isOpen={projectLibraryOpen}
        currentPayload={serializeStudioProject({ posterData, labPhotos, customTemplates })}
        currentTemplateName={activeTemplateLabel}
        currentPhotoCount={usedPhotoCount}
        currentPreviewSrc={posterData.photoSlots.find((slot) => Boolean(slot.src))?.src}
        onClose={() => setProjectLibraryOpen(false)}
        onLoadProject={handleLoadLibraryProject}
      />

      {shortcutsOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setShortcutsOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="shortcuts-title" dir="rtl" className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Keyboard className="h-4 w-4" /></span><div><h2 id="shortcuts-title" className="text-sm font-black text-slate-900">میانبرهای صفحه‌کلید</h2><p className="mt-0.5 text-[10px] text-slate-400">کنترل سریع‌تر محیط طراحی</p></div></div>
              <button type="button" onClick={() => setShortcutsOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800" aria-label="بستن"><span className="text-xl leading-none">×</span></button>
            </header>
            <div className="space-y-2 p-5">
              {[
                ['Ctrl / ⌘ + Z', 'بازگردانی آخرین تغییر'],
                ['Ctrl / ⌘ + Shift + Z', 'انجام دوباره تغییر'],
                ['Ctrl / ⌘ + Y', 'انجام دوباره تغییر'],
                ['Ctrl / ⌘ + S', 'باز کردن کتابخانه و ذخیره نسخه'],
                ['Esc', 'خروج از پیش‌نمایش تمام‌صفحه'],
                ['0', 'بازگشت بزرگنمایی به ۱۰۰٪'],
                ['?', 'نمایش همین راهنما'],
              ].map(([key, description]) => <div key={key} className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-3.5 py-3"><span className="text-xs text-slate-600">{description}</span><kbd dir="ltr" className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[10px] font-bold text-slate-700 shadow-sm">{key}</kbd></div>)}
            </div>
            <footer className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-3"><button type="button" onClick={() => setShortcutsOpen(false)} className="h-9 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800">متوجه شدم</button></footer>
          </section>
        </div>
      )}
    </div>
  );
}
