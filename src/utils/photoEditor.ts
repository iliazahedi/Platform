export type PhotoFilterPresetId = 'none' | 'vivid' | 'cool' | 'warm' | 'bw';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BlurBrushStroke {
  points: Array<{ x: number; y: number }>;
  radius: number;
}

export interface PhotoSourceEditState {
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  preset: PhotoFilterPresetId;
  crop: CropRect;
  blurStrokes: BlurBrushStroke[];
}

export const DEFAULT_CROP_RECT: CropRect = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
};

export const DEFAULT_SOURCE_EDIT_STATE: PhotoSourceEditState = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  warmth: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
  preset: 'none',
  crop: { ...DEFAULT_CROP_RECT },
  blurStrokes: [],
};

export const PHOTO_FILTER_PRESETS: Array<{
  id: PhotoFilterPresetId;
  label: string;
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
}> = [
  { id: 'none', label: 'اصلی', brightness: 100, contrast: 100, saturate: 100, warmth: 0 },
  { id: 'vivid', label: 'واضح و پرنور', brightness: 108, contrast: 114, saturate: 115, warmth: 4 },
  { id: 'cool', label: 'آبی سرد (ICPC)', brightness: 102, contrast: 108, saturate: 95, warmth: -18 },
  { id: 'warm', label: 'گرم و صمیمی', brightness: 105, contrast: 106, saturate: 110, warmth: 20 },
  { id: 'bw', label: 'سیاه‌وسفید', brightness: 104, contrast: 120, saturate: 0, warmth: 0 },
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function clampCropRect(
  input: Partial<CropRect>,
  minSize = 0.15,
): CropRect {
  const safeMin = clamp(minSize, 0.05, 0.9);
  const x = clamp(Number(input.x ?? 0), 0, 1 - safeMin);
  const y = clamp(Number(input.y ?? 0), 0, 1 - safeMin);
  const width = clamp(Number(input.width ?? 1), safeMin, 1 - x);
  const height = clamp(Number(input.height ?? 1), safeMin, 1 - y);
  return {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    width: Number(width.toFixed(4)),
    height: Number(height.toFixed(4)),
  };
}

export function computeAspectCropRect(
  targetAspect: number | null,
  imageAspect: number,
): CropRect {
  if (!targetAspect || targetAspect <= 0 || imageAspect <= 0) {
    return { ...DEFAULT_CROP_RECT };
  }

  let width = 1;
  let height = 1;

  if (imageAspect > targetAspect) {
    width = targetAspect / imageAspect;
    height = 1;
  } else {
    width = 1;
    height = imageAspect / targetAspect;
  }

  return clampCropRect({
    x: (1 - width) / 2,
    y: (1 - height) / 2,
    width,
    height,
  });
}

export function buildSourceCssFilter(state: PhotoSourceEditState): string {
  const filters = [
    `brightness(${state.brightness}%)`,
    `contrast(${state.contrast}%)`,
    `saturate(${state.saturate}%)`,
  ];
  if (state.warmth > 0) {
    filters.push(`sepia(${Math.round(state.warmth * 0.75)}%)`);
  }
  return filters.join(' ');
}

export function getTransformedImageDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotationDeg: number,
): { width: number; height: number } {
  const rad = (rotationDeg * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));
  return {
    width: Math.max(1, Math.round(naturalWidth * absCos + naturalHeight * absSin)),
    height: Math.max(1, Math.round(naturalWidth * absSin + naturalHeight * absCos)),
  };
}

export function renderTransformedPhotoCanvas(
  img: HTMLImageElement,
  state: PhotoSourceEditState,
  maxLongEdge = 1600,
): HTMLCanvasElement {
  const { width: rawW, height: rawH } = getTransformedImageDimensions(
    img.naturalWidth,
    img.naturalHeight,
    state.rotation,
  );
  const scale = Math.min(1, maxLongEdge / Math.max(rawW, rawH));
  const W = Math.max(1, Math.round(rawW * scale));
  const H = Math.max(1, Math.round(rawH * scale));

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = W;
  baseCanvas.height = H;
  const ctx = baseCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.save();
  ctx.filter = buildSourceCssFilter(state);
  ctx.translate(W / 2, H / 2);
  ctx.rotate((state.rotation * Math.PI) / 180);
  ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
  ctx.drawImage(
    img,
    (-img.naturalWidth * scale) / 2,
    (-img.naturalHeight * scale) / 2,
    img.naturalWidth * scale,
    img.naturalHeight * scale,
  );
  ctx.restore();

  if (state.warmth < 0) {
    ctx.save();
    ctx.fillStyle = `rgba(37, 99, 235, ${Math.min(0.22, Math.abs(state.warmth) * 0.0045)})`;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (state.blurStrokes.length > 0) {
    const blurCanvas = document.createElement('canvas');
    blurCanvas.width = W;
    blurCanvas.height = H;
    const blurCtx = blurCanvas.getContext('2d');

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = W;
    maskCanvas.height = H;
    const maskCtx = maskCanvas.getContext('2d');

    if (blurCtx && maskCtx) {
      blurCtx.filter = `blur(${Math.max(8, Math.round(Math.max(W, H) * 0.018))}px)`;
      blurCtx.drawImage(baseCanvas, 0, 0);

      maskCtx.strokeStyle = '#000000';
      maskCtx.fillStyle = '#000000';
      maskCtx.lineCap = 'round';
      maskCtx.lineJoin = 'round';

      const minDim = Math.min(W, H);
      for (const stroke of state.blurStrokes) {
        if (stroke.points.length === 0) continue;
        const pxRadius = Math.max(6, stroke.radius * minDim);
        if (stroke.points.length === 1) {
          maskCtx.beginPath();
          maskCtx.arc(
            stroke.points[0].x * W,
            stroke.points[0].y * H,
            pxRadius,
            0,
            Math.PI * 2,
          );
          maskCtx.fill();
        } else {
          maskCtx.lineWidth = pxRadius * 2;
          maskCtx.beginPath();
          maskCtx.moveTo(stroke.points[0].x * W, stroke.points[0].y * H);
          for (let i = 1; i < stroke.points.length; i++) {
            maskCtx.lineTo(stroke.points[i].x * W, stroke.points[i].y * H);
          }
          maskCtx.stroke();
        }
      }

      blurCtx.globalCompositeOperation = 'destination-in';
      blurCtx.filter = 'none';
      blurCtx.drawImage(maskCanvas, 0, 0);

      ctx.drawImage(blurCanvas, 0, 0);
    }
  }

  return baseCanvas;
}

export async function bakeEditedPhotoDataUrl(
  src: string,
  state: PhotoSourceEditState,
  maxLongEdge = 1600,
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('بارگذاری تصویر برای ذخیره ناموفق بود.'));
    el.src = src;
  });

  const fullCanvas = renderTransformedPhotoCanvas(img, state, maxLongEdge);
  const crop = clampCropRect(state.crop);
  const sx = Math.round(crop.x * fullCanvas.width);
  const sy = Math.round(crop.y * fullCanvas.height);
  const sw = Math.max(1, Math.round(crop.width * fullCanvas.width));
  const sh = Math.max(1, Math.round(crop.height * fullCanvas.height));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = sw;
  outCanvas.height = sh;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Canvas 2D context unavailable');
  }
  outCtx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

  return outCanvas.toDataURL('image/jpeg', 0.94);
}
