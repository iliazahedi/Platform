import {
  ACCENT_PALETTES,
  buildCssFilter,
  clampClassicTripleSettings,
  clampOverlay,
  clampTextSettings,
  clampUniversitySettings,
  CLASSIC_TRIPLE_PHOTO_RECTS,
  CLASSIC_TRIPLE_TEMPLATE_SRC,
  formatTopicList,
  getCustomTemplateDimensions,
  getExportDimensions,
  getExportMimeAndExtension,
  getPosterFontCss,
  UNIVERSITY_COLLAGE_RECTS,
  type CustomPosterTemplate,
  type ExportFormat,
  type ImageResolution,
  type PhotoAdjustments,
  type PosterData,
  type PosterOverlay,
} from './posterConfig';
import { generateQrDataUrl } from './qrHelper';

const CORPORATE_TEMPLATE_SRC =
  '/assets/aistudio/Corporate_Blue_Gold_Poster_Template_6ce4c2e8.png';

function getVisiblePosterOverlays(
  data: PosterData,
  customTemplate?: CustomPosterTemplate,
): PosterOverlay[] {
  return (data.overlays ?? []).filter(
    (overlay) => !overlay.sourceTemplateId || overlay.sourceTemplateId === customTemplate?.id,
  );
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number],
) {
  const [rt, rb] = Array.isArray(r) ? r : [r, r];
  ctx.beginPath();
  ctx.moveTo(x + rt, y);
  ctx.arcTo(x + w, y, x + w, y + h, rt);
  ctx.arcTo(x + w, y + h, x, y + h, rb);
  ctx.arcTo(x, y + h, x, y, rb);
  ctx.arcTo(x, y, x + w, y, rt);
  ctx.closePath();
}

function drawEditedCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number | [number, number],
  adj?: PhotoAdjustments,
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  if (adj) {
    ctx.filter = buildCssFilter(adj);
  }

  const cx = x + w / 2;
  const cy = y + h / 2;
  const panX = adj ? (adj.panX / 100) * w : 0;
  const panY = adj ? (adj.panY / 100) * h : 0;
  const zoom = adj ? adj.zoom : 1;
  const rotRad = adj ? (adj.rotation * Math.PI) / 180 : 0;

  ctx.translate(cx + panX, cy + panY);
  ctx.scale(zoom, zoom);
  ctx.rotate(rotRad);

  const swapDims = adj && (adj.rotation === 90 || adj.rotation === 270);
  const targetW = swapDims ? h : w;
  const targetH = swapDims ? w : h;

  ctx.beginPath();
  ctx.rect(-targetW / 2, -targetH / 2, targetW, targetH);
  ctx.clip();

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;

  if (imgRatio > boxRatio) {
    drawH = targetH;
    drawW = targetH * imgRatio;
  } else {
    drawW = targetW;
    drawH = targetW / imgRatio;
  }

  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function wrapRtlText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

const CORPORATE_EXPORT_RECTS = [
  { top: 0.021, left: 0.191, width: 0.618, height: 0.158, radius: 42 },
  { top: 0.351, left: 0.098, width: 0.804, height: 0.121, radius: 28 },
  { top: 0.502, left: 0.098, width: 0.804, height: 0.109, radius: 28 },
  { top: 0.643, left: 0.098, width: 0.804, height: 0.095, radius: 28 },
  { top: 0.766, left: 0.098, width: 0.804, height: 0.078, radius: 24 },
];

async function drawPosterOverlays(
  ctx: CanvasRenderingContext2D,
  overlays: PosterOverlay[] | undefined,
  W: number,
  H: number,
) {
  if (!overlays || overlays.length === 0) return;
  const scaleFactor = W / 1023;

  for (const raw of overlays) {
    const ov = clampOverlay(raw);
    const x = (ov.x / 100) * W;
    const y = (ov.y / 100) * H;
    const boxW = (ov.width / 100) * W;

    if (ov.type === 'text') {
      const fontCss = getPosterFontCss(ov.fontFamily ?? 'vazirmatn');
      const fontSize = (ov.fontSize ?? 22) * scaleFactor;
      const padding = (ov.padding ?? 10) * scaleFactor;
      const padX = Math.round(padding * 1.4);
      const padY = Math.round(padding);
      const lineStep = fontSize * (ov.lineHeight ?? 1.35);

      ctx.save();
      ctx.globalAlpha = ov.opacity / 100;
      ctx.font = `${ov.fontWeight ?? 700} ${fontSize}px ${fontCss}`;
      const lines = wrapRtlText(ctx, ov.text || '', Math.max(40, boxW - padX * 2)).slice(0, 6);
      const boxH = Math.max(fontSize * (ov.lineHeight ?? 1.35) + padY * 2, lines.length * lineStep + padY * 2);

      const cx = x + boxW / 2;
      const cy = y + boxH / 2;
      ctx.translate(cx, cy);
      ctx.rotate((ov.rotation * Math.PI) / 180);

      const radius = (ov.radius ?? 14) * scaleFactor;
      if (ov.bgColor && ov.bgColor !== 'transparent') {
        ctx.fillStyle = ov.bgColor;
        drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, radius);
        ctx.fill();
      }
      if (ov.borderColor && ov.borderColor !== 'transparent') {
        ctx.strokeStyle = ov.borderColor;
        ctx.lineWidth = Math.max(1.5, 2.5 * scaleFactor);
        drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, radius);
        ctx.stroke();
      }

      ctx.direction = 'rtl';
      ctx.textAlign = ov.textAlign ?? 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ov.color || '#FFFFFF';
      if (ov.shadow !== false) {
        ctx.shadowColor = 'rgba(0,0,0,.28)';
        ctx.shadowBlur = 5 * scaleFactor;
        ctx.shadowOffsetY = 2 * scaleFactor;
      }
      const totalTextH = lines.length * lineStep;
      const textAnchorX = ov.textAlign === 'right'
        ? -boxW / 2 + padX
        : ov.textAlign === 'left'
          ? boxW / 2 - padX
          : 0;
      let ty = -totalTextH / 2 + lineStep / 2;
      for (const line of lines) {
        ctx.fillText(line, textAnchorX, ty, Math.max(30, boxW - padX * 2));
        ty += lineStep;
      }
      ctx.restore();
      continue;
    }

    if (ov.type === 'qr') {
      try {
        const qrSrc = await generateQrDataUrl(
          ov.qrValue || 'https://icpc.global',
          ov.qrColor || '#0F172A',
          ov.qrBgColor || '#FFFFFF',
        );
        const qrImg = await loadImage(qrSrc);
        const pad = Math.round(boxW * 0.07);
        const hasLabel = Boolean(ov.qrLabel && ov.qrLabel.trim().length > 0);
        const labelFontSize = Math.max(11, Math.round(boxW * 0.1));
        const labelH = hasLabel ? Math.round(labelFontSize * 1.55) : 0;
        const innerSize = boxW - pad * 2;
        const boxH = innerSize + pad * 2 + labelH;

        ctx.save();
        ctx.globalAlpha = ov.opacity / 100;
        ctx.translate(x + boxW / 2, y + boxH / 2);
        ctx.rotate((ov.rotation * Math.PI) / 180);

        const bg = ov.qrBgColor && ov.qrBgColor !== 'transparent' ? ov.qrBgColor : '#FFFFFF';
        ctx.fillStyle = bg;
        drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, Math.round(14 * scaleFactor));
        ctx.fill();

        ctx.drawImage(qrImg, -innerSize / 2, -boxH / 2 + pad, innerSize, innerSize);

        if (hasLabel && ov.qrLabel) {
          ctx.direction = 'rtl';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = ov.qrColor || '#0F172A';
          ctx.font = `700 ${labelFontSize}px Vazirmatn, sans-serif`;
          ctx.fillText(
            ov.qrLabel.trim(),
            0,
            -boxH / 2 + pad + innerSize + labelH / 2,
            boxW - pad,
          );
        }
        ctx.restore();
      } catch {
        // Ignore broken QR render
      }
      continue;
    }

    if (ov.type === 'logo' && ov.imageSrc) {
      try {
        const logoImg = await loadImage(ov.imageSrc);
        const aspect = logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth);
        const boxH = boxW * aspect;
        ctx.save();
        ctx.globalAlpha = ov.opacity / 100;
        ctx.translate(x + boxW / 2, y + boxH / 2);
        ctx.rotate((ov.rotation * Math.PI) / 180);
        ctx.drawImage(logoImg, -boxW / 2, -boxH / 2, boxW, boxH);
        ctx.restore();
      } catch {
        // Ignore broken logo image
      }
    }
  }
}

function finalizeCanvasOutput(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
): Promise<{ dataUrl: string; blob: Blob }> {
  const { mimeType } = getExportMimeAndExtension(format);
  const quality = format === 'png' ? undefined : 0.94;
  const dataUrl = canvas.toDataURL(mimeType, quality);
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve({ dataUrl, blob });
          return;
        }
        const byteStr = atob(dataUrl.split(',')[1] || '');
        const bytes = new Uint8Array(byteStr.length);
        for (let i = 0; i < byteStr.length; i++) bytes[i] = byteStr.charCodeAt(i);
        resolve({ dataUrl, blob: new Blob([bytes], { type: mimeType }) });
      },
      mimeType,
      quality,
    );
  });
}

async function exportFramedTemplatePoster(
  data: PosterData,
  resolution: ImageResolution,
  customTemplate: CustomPosterTemplate | undefined,
  format: ExportFormat,
): Promise<{ width: number; height: number; dataUrl: string; blob: Blob; format: ExportFormat }> {
  const { width, height } = customTemplate
    ? getCustomTemplateDimensions(
        resolution,
        customTemplate.naturalWidth,
        customTemplate.naturalHeight,
      )
    : getExportDimensions(resolution, '2:3');

  const W = 1023;
  const H = customTemplate
    ? Math.max(1, Math.round((W * customTemplate.naturalHeight) / Math.max(1, customTemplate.naturalWidth)))
    : 1537;
  const scaleX = width / W;
  const scaleY = height / H;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.scale(scaleX, scaleY);

  const bgSrc = customTemplate ? customTemplate.backgroundSrc : CORPORATE_TEMPLATE_SRC;
  const templateImg = await loadImage(bgSrc);
  ctx.drawImage(templateImg, 0, 0, W, H);

  const rects = customTemplate
    ? customTemplate.photoRects.map((r) => ({
        top: r.y / 100,
        left: r.x / 100,
        width: r.width / 100,
        height: r.height / 100,
        radius: r.radius * (W / 460),
      }))
    : CORPORATE_EXPORT_RECTS;

  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i];
    const slot = data.photoSlots[i];
    if (!slot || !slot.src) continue;

    const x = Math.round(W * rect.left);
    const y = Math.round(H * rect.top);
    const w = Math.round(W * rect.width);
    const h = Math.round(H * rect.height);

    try {
      const photoImg = await loadImage(slot.src);
      drawEditedCoverImage(ctx, photoImg, x, y, w, h, rect.radius, slot.adjustments);
    } catch {
      // Leave frame untouched if photo cannot be loaded
    }
  }

  const showTextBox = customTemplate ? customTemplate.showTextBox : true;
  if (showTextBox) {
    const ts = clampTextSettings(data.textSettings);
    const titleFontCss = getPosterFontCss(ts.titleFontFamily);
    const subtitleFontCss = getPosterFontCss(ts.subtitleFontFamily);
    const effectiveTitleWeight = ts.titleFontFamily === 'lalezar' ? 400 : ts.titleWeight;
    const effectiveSubWeight = ts.subtitleFontFamily === 'lalezar' ? 400 : ts.subtitleWeight;

    const b2Left = customTemplate
      ? Math.round(W * ((customTemplate.textRect.x + 1.5) / 100))
      : Math.round(W * 0.215);
    const b2Right = customTemplate
      ? Math.round(W * ((customTemplate.textRect.x + customTemplate.textRect.width - 1.5) / 100))
      : Math.round(W * 0.785);
    const b2CenterX = Math.round((b2Left + b2Right) / 2);
    const b2MaxW = Math.max(80, b2Right - b2Left);
    const anchorX =
      ts.textAlign === 'right' ? b2Right : ts.textAlign === 'left' ? b2Left : b2CenterX;
    const boxMidY = customTemplate
      ? Math.round(H * ((customTemplate.textRect.y + customTemplate.textRect.height / 2) / 100))
      : 401;

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = ts.textAlign;
    ctx.textBaseline = 'top';

    if (ts.textShadow === 'soft') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
    } else if (ts.textShadow === 'strong') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
    }

    ctx.font = `${effectiveTitleWeight} ${ts.titleFontSize}px ${titleFontCss}`;
    const titleLines = wrapRtlText(ctx, data.title, b2MaxW).slice(0, 2);
    const titleLineStep = ts.titleFontSize * 1.2;
    const titleBlockH = titleLines.length * titleLineStep;

    ctx.font = `${effectiveSubWeight} ${ts.subtitleFontSize}px ${subtitleFontCss}`;
    const subLines = ts.showSubtitle ? wrapRtlText(ctx, data.subtitle, b2MaxW).slice(0, 3) : [];
    const subLineStep = ts.subtitleFontSize * ts.lineHeight;
    const subBlockH =
      ts.showSubtitle && subLines.length > 0
        ? ts.titleSubtitleGap + subLines.length * subLineStep
        : 0;

    const totalBlockH = titleBlockH + subBlockH;
    const boxCenterY = boxMidY + ts.verticalOffset;
    let cursorY = boxCenterY - totalBlockH / 2;

    ctx.fillStyle = ts.titleColor;
    ctx.font = `${effectiveTitleWeight} ${ts.titleFontSize}px ${titleFontCss}`;
    for (const line of titleLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += titleLineStep;
    }

    if (ts.showSubtitle && subLines.length > 0) {
      cursorY += ts.titleSubtitleGap;
      ctx.fillStyle = ts.subtitleColor;
      ctx.font = `${effectiveSubWeight} ${ts.subtitleFontSize}px ${subtitleFontCss}`;
      for (const line of subLines) {
        ctx.fillText(line, anchorX, cursorY);
        cursorY += subLineStep;
      }
    }
    ctx.restore();
  }

  await drawPosterOverlays(ctx, getVisiblePosterOverlays(data, customTemplate), W, H);
  const output = await finalizeCanvasOutput(canvas, format);
  return { width, height, ...output, format };
}

async function exportUniversityTemplatePoster(
  data: PosterData,
  resolution: ImageResolution,
  format: ExportFormat,
): Promise<{ width: number; height: number; dataUrl: string; blob: Blob; format: ExportFormat }> {
  const { width, height } = getExportDimensions(resolution, '3:4');
  const W = 960;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }
  ctx.scale(width / W, height / H);

  const ut = clampUniversitySettings(data.universityTemplate);
  const ts = clampTextSettings(data.textSettings);
  const titleFontCss = getPosterFontCss(ts.titleFontFamily);
  const subFontCss = getPosterFontCss(ts.subtitleFontFamily);

  // Base background
  ctx.fillStyle = ut.dividerColor;
  ctx.fillRect(0, 0, W, H);

  // 1. Photo Mosaic Slots
  for (let i = 0; i < UNIVERSITY_COLLAGE_RECTS.length; i++) {
    const rect = UNIVERSITY_COLLAGE_RECTS[i];
    const slot = data.photoSlots[i];
    const x = (rect.left / 100) * W;
    const y = (rect.top / 100) * H;
    const w = (rect.width / 100) * W;
    const h = (rect.height / 100) * H;

    ctx.fillStyle = '#DDE5F2';
    ctx.fillRect(x, y, w, h);

    if (slot && slot.src) {
      try {
        const photoImg = await loadImage(slot.src);
        drawEditedCoverImage(ctx, photoImg, x, y, w, h, 0, slot.adjustments);
      } catch {
        // Leave placeholder tint if photo fails
      }
    }
  }

  // 2. Left Spacer Notch & Photo Dividers
  ctx.fillStyle = ut.dividerColor;
  ctx.fillRect(0, 0.351 * H, 0.553 * W, 0.114 * H);

  if (ut.dividerWidth > 0) {
    const divPx = Math.max(1, ut.dividerWidth * 0.5);
    ctx.fillStyle = ut.dividerColor;
    ctx.fillRect(0.5645 * W - divPx / 2, 0.084 * H, divPx, 0.267 * H);
    ctx.fillRect(0, 0.351 * H - divPx / 2, W, divPx);
    ctx.fillRect(0.553 * W - divPx / 2, 0.351 * H, divPx, 0.491 * H);
    ctx.fillRect(0.553 * W, 0.675 * H - divPx / 2, 0.447 * W, divPx);
  }

  // 3. Top Curved Header Wave
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 115);
  ctx.quadraticCurveTo(480, 145, 960, 113);
  ctx.strokeStyle = ut.dividerColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(960, 0);
  ctx.lineTo(960, 109);
  ctx.quadraticCurveTo(480, 141, 0, 111);
  ctx.closePath();
  ctx.fillStyle = ut.navyColor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 111);
  ctx.quadraticCurveTo(480, 141, 960, 109);
  ctx.strokeStyle = ut.goldColor;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Header Left: University Logo Box
  if (ut.showUniversityLogoBox) {
    const bx = 0.053 * W;
    const by = 18;
    const bw = 0.089 * W;
    const bh = 74;
    if (ut.universityLogoSrc) {
      try {
        const logoImg = await loadImage(ut.universityLogoSrc);
        const ratio = Math.min(bw / logoImg.naturalWidth, bh / logoImg.naturalHeight);
        const dw = logoImg.naturalWidth * ratio;
        const dh = logoImg.naturalHeight * ratio;
        ctx.drawImage(logoImg, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
      } catch {
        // Ignore broken logo
      }
    } else {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, bx, by, bw, bh, 5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = `600 12px ${titleFontCss}`;
      const words = ut.universityLogoLabel.split(' ');
      if (words.length >= 2) {
        ctx.fillText(words[0], bx + bw / 2, by + bh / 2 - 8, bw - 8);
        ctx.fillText(words.slice(1).join(' '), bx + bw / 2, by + bh / 2 + 9, bw - 8);
      } else {
        ctx.fillText(ut.universityLogoLabel, bx + bw / 2, by + bh / 2, bw - 8);
      }
      ctx.restore();
    }
  }

  // Header Center: University & Faculty Text
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 20px ${titleFontCss}`;
  ctx.fillText(ut.universityTitle, W / 2, 41, W * 0.56);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.font = `700 19.5px ${titleFontCss}`;
  ctx.fillText(ut.facultyTitle, W / 2, 69, W * 0.56);
  ctx.restore();

  // Header Right: Official ICPC Emblem
  if (ut.showIcpcHeaderLogo) {
    ctx.save();
    ctx.direction = 'ltr';
    const tx = 875;
    const ty = 22;
    // Gold Trophy Silhouette
    ctx.fillStyle = ut.goldColor;
    ctx.beginPath();
    ctx.moveTo(tx + 12, ty + 6);
    ctx.lineTo(tx + 44, ty + 6);
    ctx.lineTo(tx + 44, ty + 20);
    ctx.quadraticCurveTo(tx + 44, ty + 36, tx + 28, ty + 36);
    ctx.quadraticCurveTo(tx + 12, ty + 36, tx + 12, ty + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tx + 24, ty + 36, 8, 10);
    ctx.fillRect(tx + 15, ty + 46, 26, 5);
    ctx.fillStyle = ut.navyColor;
    ctx.fillRect(tx + 16, ty + 12, 24, 3.5);
    ctx.fillRect(tx + 16, ty + 19, 24, 3.5);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 31px Vazirmatn, sans-serif';
    ctx.fillText('icpc', tx + 6, ty + 4);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 8.5px Vazirmatn, sans-serif';
    ctx.fillText('International Collegiate', tx + 6, ty + 36);
    ctx.fillText('Programming Contest', tx + 6, ty + 46);
    ctx.restore();
  }

  // 4. Bottom Curved Footer Wave & Diagonal Stripes
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 1069);
  ctx.quadraticCurveTo(480, 1029, 960, 1058);
  ctx.strokeStyle = ut.dividerColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 1074);
  ctx.quadraticCurveTo(480, 1034, 960, 1063);
  ctx.lineTo(960, 1280);
  ctx.lineTo(0, 1280);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = ut.navyColor;
  ctx.fillRect(0, 1030, W, 250);

  const isBlueNavy =
    ut.navyColor === '#0B1F4D' || ut.navyColor === '#172554' || ut.navyColor === '#0F172A';
  ctx.fillStyle = isBlueNavy ? 'rgba(29, 78, 216, 0.65)' : 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.moveTo(562, 1048);
  ctx.lineTo(584, 1048);
  ctx.lineTo(504, 1280);
  ctx.lineTo(482, 1280);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(596, 1048);
  ctx.lineTo(618, 1048);
  ctx.lineTo(538, 1280);
  ctx.lineTo(516, 1280);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(0, 1074);
  ctx.quadraticCurveTo(480, 1034, 960, 1063);
  ctx.strokeStyle = ut.goldColor;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Footer Icons (Left)
  if (ut.showFooterIcons) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    const iy = 1175;
    // Lightbulb outline
    ctx.beginPath();
    ctx.arc(80, iy - 6, 12, Math.PI * 0.78, Math.PI * 0.22, false);
    ctx.lineTo(86, iy + 8);
    ctx.lineTo(74, iy + 8);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(75, iy + 13);
    ctx.lineTo(85, iy + 13);
    ctx.stroke();

    // Divider 1
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(126, iy - 22);
    ctx.lineTo(126, iy + 22);
    ctx.stroke();

    // </> Code symbol
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 25px "JetBrains Mono", monospace';
    ctx.fillText('</>', 174, iy);

    // Divider 2
    ctx.beginPath();
    ctx.moveTo(222, iy - 22);
    ctx.lineTo(222, iy + 22);
    ctx.stroke();

    // Trophy outline
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(258, iy - 12);
    ctx.lineTo(282, iy - 12);
    ctx.lineTo(282, iy - 1);
    ctx.quadraticCurveTo(282, iy + 9, 270, iy + 9);
    ctx.quadraticCurveTo(258, iy + 9, 258, iy - 1);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(270, iy + 9);
    ctx.lineTo(270, iy + 17);
    ctx.moveTo(261, iy + 17);
    ctx.lineTo(279, iy + 17);
    ctx.stroke();
    ctx.restore();
  }

  // Footer Slogan (Right)
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  const maxFooterW = ut.showFooterIcons ? W * 0.56 : W * 0.9;
  const fRight = W * 0.955;
  ctx.font = `800 26px ${titleFontCss}`;
  const headText = `${ut.footerHeadline} `;
  const headW = ctx.measureText(headText).width;
  const highW = ctx.measureText(ut.footerHighlight).width;
  const totalHeadW = headW + highW;
  const scaleFooterHead = totalHeadW > maxFooterW ? maxFooterW / totalHeadW : 1;
  ctx.save();
  ctx.translate(fRight, 1148);
  ctx.scale(scaleFooterHead, scaleFooterHead);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(headText, 0, 0);
  ctx.fillStyle = ut.goldColor;
  ctx.fillText(ut.footerHighlight, -headW, 0);
  ctx.restore();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = `500 17px ${subFontCss}`;
  ctx.fillText(ut.footerSubtitle, fRight, 1188, maxFooterW);
  ctx.restore();

  // 5. Center Floating Plaque & Gold Instructor Pill
  const px = 0.1615 * W;
  const py = 0.3617 * H;
  const pw = 0.6391 * W;
  const ph = 0.1165 * H;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = ut.navyColor;
  drawRoundedRect(ctx, px, py, pw, ph, 22);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, px, py, pw, ph, 22);
  ctx.stroke();

  if (ut.showCenterIcon) {
    const lx = px + 34;
    const ly = py + 30;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, lx, ly, 86, 54, 6);
    ctx.fill();
    ctx.fillStyle = ut.navyColor;
    drawRoundedRect(ctx, lx + 8, ly + 8, 70, 38, 3);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 22px "JetBrains Mono", monospace';
    ctx.fillText('</>', lx + 43, ly + 27);
    ctx.beginPath();
    ctx.moveTo(lx - 10, ly + 60);
    ctx.lineTo(lx + 96, ly + 60);
    ctx.lineTo(lx + 90, ly + 70);
    ctx.lineTo(lx - 4, ly + 70);
    ctx.closePath();
    ctx.fill();
  }

  const textAreaLeft = ut.showCenterIcon ? px + 140 : px + 24;
  const textAreaRight = px + pw - 24;
  const textCenterX = (textAreaLeft + textAreaRight) / 2;
  const textMaxW = textAreaRight - textAreaLeft;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (ts.textShadow === 'soft') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
  } else if (ts.textShadow === 'strong') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
  }
  const plaqueFontSize = Math.max(20, Math.round(ts.titleFontSize * 0.72));
  const effWeight = ts.titleFontFamily === 'lalezar' ? 400 : ts.titleWeight;
  ctx.fillStyle = ts.titleColor;
  ctx.font = `${effWeight} ${plaqueFontSize}px ${titleFontCss}`;
  ctx.fillText(ut.plaqueTitle, textCenterX, py + 44, textMaxW);
  ctx.restore();

  if (ut.eventHighlight) {
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ut.goldColor;
    ctx.font = 'italic 900 44px Amiri, Georgia, serif';
    const hlY = py + 95;
    ctx.fillText(ut.eventHighlight, textCenterX, hlY, textMaxW * 0.65);

    if (ut.showHighlightLines) {
      const measuredW = Math.min(textMaxW * 0.65, ctx.measureText(ut.eventHighlight).width);
      const lineGap = 16;
      const lineLen = Math.min(64, Math.max(24, (textMaxW - measuredW) / 2 - lineGap - 8));
      ctx.strokeStyle = ut.goldColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(textCenterX - measuredW / 2 - lineGap - lineLen, hlY);
      ctx.lineTo(textCenterX - measuredW / 2 - lineGap, hlY);
      ctx.moveTo(textCenterX + measuredW / 2 + lineGap, hlY);
      ctx.lineTo(textCenterX + measuredW / 2 + lineGap + lineLen, hlY);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Gold Instructor Pill Badge
  if (ut.showInstructorBadge && ut.instructorText) {
    const pillW = pw * 0.65;
    const pillH = 44;
    const pillX = px + (pw - pillW) / 2;
    const pillY = py + ph - pillH / 2 + 4;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = ut.goldColor;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ut.navyColor;
    ctx.font = `800 19.5px ${subFontCss}`;
    ctx.fillText(ut.instructorText, pillX + pillW / 2, pillY + pillH / 2 + 1, pillW - 24);
    ctx.restore();
  }
  ctx.restore();

  await drawPosterOverlays(ctx, getVisiblePosterOverlays(data), W, H);
  const output = await finalizeCanvasOutput(canvas, format);
  return { width, height, ...output, format };
}

async function exportClassicTriplePoster(
  data: PosterData,
  resolution: ImageResolution,
  format: ExportFormat,
): Promise<{ width: number; height: number; dataUrl: string; blob: Blob; format: ExportFormat }> {
  const { width, height } = getExportDimensions(resolution, '2:3');
  const W = 1024;
  const H = 1536;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }
  ctx.scale(width / W, height / H);

  const templateImg = await loadImage(CLASSIC_TRIPLE_TEMPLATE_SRC);
  ctx.drawImage(templateImg, 0, 0, W, H);

  const ct = clampClassicTripleSettings(data.classicTripleTemplate);
  const ts = clampTextSettings(data.textSettings);
  const titleFontCss = getPosterFontCss(ts.titleFontFamily);
  const subtitleFontCss = getPosterFontCss(ts.subtitleFontFamily);
  const effTitleWeight = ts.titleFontFamily === 'lalezar' ? 400 : ts.titleWeight;
  const effSubWeight = ts.subtitleFontFamily === 'lalezar' ? 400 : ts.subtitleWeight;

  // 1. Top Header / Logo / Photo Card Mask & Content
  const hx = 0.1725 * W;
  const hy = 0.013 * H;
  const hw = 0.655 * W;
  const hh = 0.1785 * H;
  const hRadii: [number, number] = [94, 32];

  ctx.save();
  ctx.fillStyle = '#EEF3FE';
  drawRoundedRect(ctx, hx, hy, hw, hh, hRadii);
  ctx.fill();
  ctx.restore();

  if (ct.headerMode === 'photo') {
    const slot4 = data.photoSlots[3];
    if (slot4?.src) {
      try {
        const photoImg = await loadImage(slot4.src);
        drawEditedCoverImage(ctx, photoImg, hx, hy, hw, hh, hRadii, slot4.adjustments);
      } catch {
        // Keep clean card fill if photo fails
      }
    }
  } else if (ct.headerMode === 'logo' && ct.headerLogoSrc) {
    try {
      const logoImg = await loadImage(ct.headerLogoSrc);
      const maxW = hw * 0.86;
      const maxH = hh * 0.82;
      const ratio = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight);
      const dw = logoImg.naturalWidth * ratio;
      const dh = logoImg.naturalHeight * ratio;
      ctx.drawImage(logoImg, hx + (hw - dw) / 2, hy + (hh - dh) / 2, dw, dh);
    } catch {
      // Ignore broken logo
    }
  } else if (ct.headerMode === 'text') {
    let logoImg: HTMLImageElement | null = null;
    if (ct.headerLogoSrc) {
      try {
        logoImg = await loadImage(ct.headerLogoSrc);
      } catch {
        logoImg = null;
      }
    }

    const innerCenterX = hx + hw / 2;
    const innerMaxW = hw * 0.88;
    const hasLogo = Boolean(logoImg);

    const blocks: Array<{ kind: 'logo' | 'badge' | 'title' | 'sub'; height: number; lines?: string[] }> = [];
    if (logoImg) {
      blocks.push({ kind: 'logo', height: hh * 0.3 });
    }
    if (ct.headerBadgeText.trim()) {
      blocks.push({ kind: 'badge', height: hasLogo ? 28 : 32 });
    }
    if (ct.headerTitle.trim()) {
      const tFontSize = hasLogo ? 31 : 38;
      ctx.font = `900 ${tFontSize}px ${titleFontCss}`;
      const lines = wrapRtlText(ctx, ct.headerTitle, innerMaxW).slice(0, 2);
      blocks.push({ kind: 'title', height: lines.length * tFontSize * 1.24, lines });
    }
    if (ct.headerSubtitle.trim()) {
      const sFontSize = hasLogo ? 18 : 21;
      ctx.font = `500 ${sFontSize}px ${subtitleFontCss}`;
      const lines = wrapRtlText(ctx, ct.headerSubtitle, innerMaxW).slice(0, 2);
      blocks.push({ kind: 'sub', height: lines.length * sFontSize * 1.35, lines });
    }

    const gap = 8;
    const totalH =
      blocks.reduce((acc, b) => acc + b.height, 0) + Math.max(0, blocks.length - 1) * gap;
    let cy = hy + (hh - totalH) / 2;

    for (const blk of blocks) {
      if (blk.kind === 'logo' && logoImg) {
        const maxW = hw * 0.44;
        const maxH = blk.height;
        const ratio = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight);
        const dw = logoImg.naturalWidth * ratio;
        const dh = logoImg.naturalHeight * ratio;
        ctx.drawImage(logoImg, innerCenterX - dw / 2, cy + (maxH - dh) / 2, dw, dh);
      } else if (blk.kind === 'badge') {
        const bFontSize = hasLogo ? 18 : 21;
        ctx.save();
        ctx.direction = 'rtl';
        ctx.font = `700 ${bFontSize}px ${subtitleFontCss}`;
        const textW = Math.min(innerMaxW - 24, ctx.measureText(ct.headerBadgeText).width);
        const pillW = textW + 32;
        const pillH = blk.height;
        ctx.fillStyle = 'rgba(6, 35, 95, 0.10)';
        drawRoundedRect(ctx, innerCenterX - pillW / 2, cy, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = ct.headerTextColor;
        ctx.fillText(ct.headerBadgeText, innerCenterX, cy + pillH / 2 + 1, innerMaxW - 24);
        ctx.restore();
      } else if (blk.kind === 'title' && blk.lines) {
        const tFontSize = hasLogo ? 31 : 38;
        const step = tFontSize * 1.24;
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = ct.headerTextColor;
        ctx.font = `900 ${tFontSize}px ${titleFontCss}`;
        blk.lines.forEach((line, idx) => {
          ctx.fillText(line, innerCenterX, cy + idx * step, innerMaxW);
        });
        ctx.restore();
      } else if (blk.kind === 'sub' && blk.lines) {
        const sFontSize = hasLogo ? 18 : 21;
        const step = sFontSize * 1.35;
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = ct.headerTextColor;
        ctx.font = `500 ${sFontSize}px ${subtitleFontCss}`;
        blk.lines.forEach((line, idx) => {
          ctx.fillText(line, innerCenterX, cy + idx * step, innerMaxW);
        });
        ctx.restore();
      }
      cy += blk.height + gap;
    }
  }

  // 2. Middle Navy Banner: Mask Baked Title/Subtitle & Optional Gold Side Lines
  ctx.save();
  ctx.fillStyle = '#06235F';
  drawRoundedRect(ctx, 0.22 * W, 0.206 * H, 0.56 * W, 0.112 * H, 14);
  ctx.fill();
  if (!ct.showGoldSideLines) {
    ctx.fillRect(0.08 * W, 0.252 * H, 0.14 * W, 0.024 * H);
    ctx.fillRect(0.78 * W, 0.252 * H, 0.14 * W, 0.024 * H);
  }
  ctx.restore();

  const bLeft = Math.round(W * 0.215);
  const bRight = Math.round(W * 0.785);
  const bCenterX = Math.round((bLeft + bRight) / 2);
  const bMaxW = Math.max(80, bRight - bLeft);
  const anchorX = ts.textAlign === 'right' ? bRight : ts.textAlign === 'left' ? bLeft : bCenterX;
  const boxMidY = Math.round(H * 0.2615);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = ts.textAlign;
  ctx.textBaseline = 'top';

  if (ts.textShadow === 'soft') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
  } else if (ts.textShadow === 'strong') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
  }

  ctx.font = `${effTitleWeight} ${ts.titleFontSize}px ${titleFontCss}`;
  const bTitleLines = wrapRtlText(ctx, ct.bannerTitle, bMaxW).slice(0, 2);
  const bTitleStep = ts.titleFontSize * 1.2;
  const bTitleH = bTitleLines.length * bTitleStep;

  ctx.font = `${effSubWeight} ${ts.subtitleFontSize}px ${subtitleFontCss}`;
  const bSubLines =
    ct.showBannerSubtitle && ct.bannerSubtitle.trim()
      ? wrapRtlText(ctx, ct.bannerSubtitle, bMaxW).slice(0, 3)
      : [];
  const bSubStep = ts.subtitleFontSize * ts.lineHeight;
  const bSubH = bSubLines.length > 0 ? ts.titleSubtitleGap + bSubLines.length * bSubStep : 0;

  let cursorY = boxMidY + ts.verticalOffset - (bTitleH + bSubH) / 2;
  ctx.fillStyle = ts.titleColor;
  ctx.font = `${effTitleWeight} ${ts.titleFontSize}px ${titleFontCss}`;
  for (const line of bTitleLines) {
    ctx.fillText(line, anchorX, cursorY);
    cursorY += bTitleStep;
  }

  if (bSubLines.length > 0) {
    cursorY += ts.titleSubtitleGap;
    ctx.fillStyle = ts.subtitleColor;
    ctx.font = `${effSubWeight} ${ts.subtitleFontSize}px ${subtitleFontCss}`;
    for (const line of bSubLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += bSubStep;
    }
  }
  ctx.restore();

  // 3. Three Main Photo Slots
  for (let i = 0; i < CLASSIC_TRIPLE_PHOTO_RECTS.length; i++) {
    const rect = CLASSIC_TRIPLE_PHOTO_RECTS[i];
    const slot = data.photoSlots[i];
    const x = Math.round((rect.left / 100) * W);
    const y = Math.round((rect.top / 100) * H);
    const w = Math.round((rect.width / 100) * W);
    const h = Math.round((rect.height / 100) * H);
    const r = rect.radius * 2.1;

    // Cover baked "جای عکس X" placeholder behind frame
    ctx.save();
    ctx.fillStyle = '#EEF3FE';
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();

    if (slot && slot.src) {
      try {
        const photoImg = await loadImage(slot.src);
        drawEditedCoverImage(ctx, photoImg, x, y, w, h, r, slot.adjustments);
      } catch {
        // Keep clean frame background if photo fails
      }
    }
  }

  // 4. Bottom Navy Footer Mask + Footer Text
  ctx.save();
  const fx0 = 0.35 * W;
  const fx1 = 0.65 * W;
  const fyTop = 0.9522 * H;
  const fySide = 0.9695 * H;
  const fyCurvePeak = 0.992 * H;
  ctx.fillStyle = '#06235F';
  ctx.beginPath();
  ctx.moveTo(fx0, fyTop);
  ctx.lineTo(fx1, fyTop);
  ctx.lineTo(fx1, fySide);
  ctx.quadraticCurveTo(W / 2, fyCurvePeak, fx0, fySide);
  ctx.closePath();
  ctx.fill();

  if (ct.showFooterText && ct.footerText.trim()) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ct.footerTextColor;
    ctx.font = `700 22px ${subtitleFontCss}`;
    ctx.fillText(ct.footerText.trim(), W / 2, 0.967 * H, W * 0.5);
  }
  ctx.restore();

  await drawPosterOverlays(ctx, getVisiblePosterOverlays(data), W, H);
  const output = await finalizeCanvasOutput(canvas, format);
  return { width, height, ...output, format };
}

export async function exportPosterImage(
  data: PosterData,
  resolution: ImageResolution,
  customTemplate?: CustomPosterTemplate,
  format: ExportFormat = 'png',
): Promise<{ width: number; height: number; dataUrl: string; blob: Blob; format: ExportFormat }> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    const ts = clampTextSettings(data.textSettings);
    const ct = clampClassicTripleSettings(data.classicTripleTemplate);
    const titleFont = getPosterFontCss(ts.titleFontFamily);
    const subFont = getPosterFontCss(ts.subtitleFontFamily);
    await Promise.allSettled([
      document.fonts.load(`${ts.titleWeight} 39px ${titleFont}`, `${data.title} ${ct.bannerTitle} ${ct.headerTitle}`),
      document.fonts.load(`${ts.subtitleWeight} 19px ${subFont}`, `${data.subtitle} ${ct.bannerSubtitle} ${ct.footerText}`),
      document.fonts.ready,
    ]);
  }

  if (data.template === 'classic-triple-frames' && !customTemplate) {
    return exportClassicTriplePoster(data, resolution, format);
  }

  if (data.template === 'university-icpc' && !customTemplate) {
    return exportUniversityTemplatePoster(data, resolution, format);
  }

  if (data.template === 'corporate-blue-gold' || customTemplate) {
    return exportFramedTemplatePoster(data, resolution, customTemplate, format);
  }

  const { width, height } = getExportDimensions(resolution, '3:4');
  const scale = width / 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.scale(scale, scale);

  const W = 960;
  const H = 1280;
  const pad = 56;
  const isDark = data.template === 'contest-dark';
  const isSwiss = data.template === 'swiss-grid';
  const palette = ACCENT_PALETTES[data.accent];

  ctx.fillStyle = isDark ? '#0B1120' : isSwiss ? '#F8FAFC' : '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (isSwiss || isDark) {
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.05)';
    ctx.lineWidth = 1;
    for (let gx = 48; gx < W; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 48; gy < H; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
  }

  const barH = 10;
  const segW = W / 3;
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, segW, barH);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(segW, 0, segW, barH);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(segW * 2, 0, segW, barH);

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  const rightX = W - pad;
  const contentW = W - pad * 2;

  ctx.fillStyle = palette.primary;
  ctx.font = '600 17px Vazirmatn, sans-serif';
  ctx.fillText(data.kicker, rightX, 46);

  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('ICPC // WORKSHOP', pad, 42);
  ctx.restore();

  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, 84);
  ctx.lineTo(W - pad, 84);
  ctx.stroke();

  ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
  ctx.font = '900 54px Vazirmatn, sans-serif';
  const titleLines = wrapRtlText(ctx, data.title, contentW);
  let cursorY = 108;
  for (const line of titleLines.slice(0, 2)) {
    ctx.fillText(line, rightX, cursorY);
    cursorY += 72;
  }

  ctx.fillStyle = palette.primary;
  ctx.font = '700 23px Vazirmatn, sans-serif';
  const subLines = wrapRtlText(ctx, data.subtitle, contentW);
  cursorY += 6;
  for (const line of subLines.slice(0, 2)) {
    ctx.fillText(line, rightX, cursorY);
    cursorY += 34;
  }

  const heroSrc = data.aiBackgroundUrl || data.photoSlots[0]?.src || data.heroPhotoSrc;
  const heroY = Math.max(cursorY + 24, 280);
  const heroH = data.showGalleryStrip ? 450 : 590;
  try {
    const heroImg = await loadImage(heroSrc);
    drawEditedCoverImage(
      ctx,
      heroImg,
      pad,
      heroY,
      contentW,
      heroH,
      16,
      data.photoSlots[0]?.adjustments,
    );
  } catch {
    ctx.fillStyle = isDark ? '#1E293B' : '#E2E8F0';
    drawRoundedRect(ctx, pad, heroY, contentW, heroH, 16);
    ctx.fill();
  }

  let nextY = heroY + heroH + 18;

  if (data.showGalleryStrip && data.galleryPhotoSrcs.length > 0) {
    const photos = data.galleryPhotoSrcs.slice(0, 3);
    const gap = 14;
    const tileW = (contentW - gap * (photos.length - 1)) / photos.length;
    const tileH = 122;

    for (let i = 0; i < photos.length; i++) {
      const tileX = W - pad - tileW * (i + 1) - gap * i;
      try {
        const thumb = await loadImage(photos[i]);
        drawEditedCoverImage(ctx, thumb, tileX, nextY, tileW, tileH, 12);
      } catch {
        ctx.fillStyle = isDark ? '#1E293B' : '#E2E8F0';
        drawRoundedRect(ctx, tileX, nextY, tileW, tileH, 12);
        ctx.fill();
      }
    }
    nextY += tileH + 26;
  } else {
    nextY += 12;
  }

  ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
  ctx.font = '400 20px Vazirmatn, sans-serif';
  const goalLines = wrapRtlText(ctx, data.goalText, contentW);
  for (const line of goalLines.slice(0, 3)) {
    ctx.fillText(line, rightX, nextY);
    nextY += 31;
  }

  nextY += 16;

  ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
  ctx.font = '800 22px Vazirmatn, sans-serif';
  ctx.fillText('محورهای اصلی کلاس رفع اشکال', rightX, nextY);
  nextY += 38;

  const topics = formatTopicList(data.topicsText);
  const colW = (contentW - 24) / 2;
  topics.slice(0, 4).forEach((topic, idx) => {
    const row = Math.floor(idx / 2);
    const col = idx % 2;
    const boxX = col === 0 ? rightX - colW : pad;
    const boxY = nextY + row * 62;

    ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.85)' : '#F8FAFC';
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.2)' : '#E2E8F0';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, boxX, boxY, colW, 48, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.primary;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillText(`0${idx + 1}`, boxX + 14, boxY + 15);
    ctx.restore();

    ctx.fillStyle = isDark ? '#E2E8F0' : '#1E293B';
    ctx.font = '500 16px Vazirmatn, sans-serif';
    ctx.fillText(topic, boxX + colW - 14, boxY + 14, colW - 54);
  });

  await drawPosterOverlays(ctx, getVisiblePosterOverlays(data), W, H);
  const output = await finalizeCanvasOutput(canvas, format);
  return { width, height, ...output, format };
}

export async function exportPosterAsPng(
  data: PosterData,
  resolution: ImageResolution,
  customTemplate?: CustomPosterTemplate,
): Promise<{ width: number; height: number; dataUrl: string }> {
  const res = await exportPosterImage(data, resolution, customTemplate, 'png');
  return { width: res.width, height: res.height, dataUrl: res.dataUrl };
}
