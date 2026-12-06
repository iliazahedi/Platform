import dotenv from 'dotenv';

// Load the local-only environment file first, then fall back to .env.
dotenv.config({ path: '.env.local' });
dotenv.config();
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { validateGenerateImageRequest } from './src/utils/posterConfig';

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-3-pro-image-preview';
const TEMPLATE_ANALYSIS_MODEL = process.env.GEMINI_TEMPLATE_MODEL || 'gemini-3.8-flash';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '18mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  app.post('/api/analyze-template', async (req: Request, res: Response) => {
    const rawImage = req.body?.imageDataUrl;
    if (typeof rawImage !== 'string') {
      res.status(400).json({ error: 'تصویر قالب برای تحلیل ارسال نشده است.' });
      return;
    }

    const match = rawImage.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match || match[2].length > 16_000_000) {
      res.status(400).json({ error: 'فرمت تصویر معتبر نیست یا حجم تصویر تحلیل بیش از حد مجاز است.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(403).json({
        error: 'برای تحلیل هوشمند قالب باید GEMINI_API_KEY را در فایل .env.local وارد کنید. می‌توانید ناحیه‌ها را در همین پنجره به‌صورت دستی تنظیم کنید.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const mimeType = match[1];
    const imageBase64 = match[2];
    const prompt = `You are a senior graphic designer and computer-vision layout analyst. Analyze the uploaded blank poster/template image. Return ONLY valid JSON with this exact structure:
{
  "summary": "short Persian sentence describing layout and style",
  "confidence": 0.0,
  "textRect": {"x":0,"y":0,"width":0,"height":0,"radius":12},
  "photoRects": [{"x":0,"y":0,"width":0,"height":0,"radius":12}],
  "additionalTextRegions": [{"id":"region-1","label":"Persian semantic label","text":"short Persian placeholder","x":0,"y":0,"width":0,"height":0,"radius":8,"fontSize":18,"color":"#FFFFFF","bgColor":"transparent","textAlign":"center"}],
  "styleProfile": {"titleFontFamily":"vazirmatn","subtitleFontFamily":"vazirmatn","titleFontSize":38,"subtitleFontSize":18,"titleWeight":900,"subtitleWeight":500,"titleColor":"#FFFFFF","subtitleColor":"#FDE68A","textAlign":"center","lineHeight":1.4,"titleSubtitleGap":8,"verticalOffset":0,"textShadow":"soft","showSubtitle":true},
  "warnings": []
}
Rules:
- Coordinates x,y,width,height MUST be percentages from 0 to 100 measured from the TOP-LEFT of the full image. Regions must stay inside the image.
- textRect is the best single main title + subtitle area. If no obvious editable text area exists, estimate the clearest open area and set a conservative rectangle.
- photoRects are only empty image placeholders / photo wells, not decorative shapes or existing photos. Detect up to 5, sorted from top to bottom (then left to right).
- additionalTextRegions are other distinct writable zones outside textRect and photoRects, such as date/time, venue, presenter, footer/contact, section labels. Detect up to 5. Do not duplicate title/subtitle.
- Do not mark existing printed text as an editable blank zone unless it is clearly a placeholder intended to be replaced. If the background already contains fixed words, add a warning in Persian.
- Infer readable title/subtitle colors from the local background; use actual hex colors. Use one of fonts: vazirmatn, lalezar, ibm-plex, rubik, noto-naskh, amiri. textAlign must be right, center, or left. textShadow must be none, soft, or strong.
- For empty blank templates with no visible boxes, infer a balanced layout and set confidence low rather than hallucinating exact placeholders.
- Return 0 photoRects if no photo placeholders are visible. Keep summary and warnings in Persian.`;

    try {
      const response = await ai.models.generateContent({
        model: TEMPLATE_ANALYSIS_MODEL,
        contents: {
          parts: [
            { inlineData: { data: imageBase64, mimeType } },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          temperature: 0.15,
          maxOutputTokens: 3000,
        },
      });

      const textOutput = (response.candidates?.[0]?.content?.parts ?? [])
        .map((part) => part.text || '')
        .join('')
        .trim();
      const cleanJson = textOutput.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      const parsed = JSON.parse(cleanJson) as Record<string, any>;
      const clampNumber = (value: unknown, fallback: number, min: number, max: number) => {
        const n = Number(value);
        return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
      };
      const safeRect = (value: any, fallback: { x: number; y: number; width: number; height: number; radius: number }) => {
        const width = clampNumber(value?.width, fallback.width, 4, 100);
        const height = clampNumber(value?.height, fallback.height, 3, 100);
        const x = clampNumber(value?.x, fallback.x, 0, 100 - width);
        const y = clampNumber(value?.y, fallback.y, 0, 100 - height);
        return { x, y, width, height, radius: clampNumber(value?.radius, fallback.radius, 0, 50) };
      };
      const textRect = safeRect(parsed.textRect, { x: 10, y: 8, width: 80, height: 18, radius: 12 });
      const photoRects = Array.isArray(parsed.photoRects)
        ? parsed.photoRects.slice(0, 5).map((r: any, i: number) => safeRect(r, { x: 10, y: 32 + i * 12, width: 80, height: 10, radius: 12 }))
        : [];
      const validHex = (value: unknown, fallback: string) =>
        typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
      const allowedFonts = ['vazirmatn', 'lalezar', 'ibm-plex', 'rubik', 'noto-naskh', 'amiri'];
      const allowedAlign = ['right', 'center', 'left'];
      const style = parsed.styleProfile && typeof parsed.styleProfile === 'object' ? parsed.styleProfile : {};
      const additionalTextRegions = Array.isArray(parsed.additionalTextRegions)
        ? parsed.additionalTextRegions.slice(0, 5).map((r: any, i: number) => ({
            ...safeRect(r, { x: 8, y: 84 - i * 10, width: 84, height: 6, radius: 8 }),
            id: typeof r?.id === 'string' ? r.id.slice(0, 40) : `region-${i + 1}`,
            label: typeof r?.label === 'string' ? r.label.slice(0, 48) : `بخش متنی ${i + 1}`,
            text: typeof r?.text === 'string' ? r.text.slice(0, 100) : `متن بخش ${i + 1}`,
            fontSize: clampNumber(r?.fontSize, 18, 12, 48),
            color: validHex(r?.color, '#FFFFFF'),
            bgColor: typeof r?.bgColor === 'string' && (/^#[0-9a-fA-F]{6}$/.test(r.bgColor) || r.bgColor === 'transparent') ? r.bgColor : 'transparent',
            textAlign: allowedAlign.includes(r?.textAlign) ? r.textAlign : 'center',
          }))
        : [];

      res.json({
        analysis: {
          summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 500) : 'چیدمان کلی قالب بررسی شد.',
          confidence: clampNumber(parsed.confidence, 0.55, 0, 1),
          textRect,
          photoRects,
          additionalTextRegions,
          styleProfile: {
            titleFontFamily: allowedFonts.includes(style.titleFontFamily) ? style.titleFontFamily : 'vazirmatn',
            subtitleFontFamily: allowedFonts.includes(style.subtitleFontFamily) ? style.subtitleFontFamily : 'vazirmatn',
            titleFontSize: clampNumber(style.titleFontSize, 38, 20, 64),
            subtitleFontSize: clampNumber(style.subtitleFontSize, 18, 12, 36),
            titleWeight: [500, 700, 900].includes(Number(style.titleWeight)) ? Number(style.titleWeight) : 900,
            subtitleWeight: [400, 500, 700].includes(Number(style.subtitleWeight)) ? Number(style.subtitleWeight) : 500,
            titleColor: validHex(style.titleColor, '#FFFFFF'),
            subtitleColor: validHex(style.subtitleColor, '#FDE68A'),
            textAlign: allowedAlign.includes(style.textAlign) ? style.textAlign : 'center',
            lineHeight: clampNumber(style.lineHeight, 1.4, 1, 2.2),
            titleSubtitleGap: clampNumber(style.titleSubtitleGap, 8, 0, 36),
            verticalOffset: clampNumber(style.verticalOffset, 0, -60, 60),
            textShadow: ['none', 'soft', 'strong'].includes(style.textShadow) ? style.textShadow : 'soft',
            showSubtitle: style.showSubtitle !== false,
          },
          warnings: Array.isArray(parsed.warnings) ? parsed.warnings.filter((w: unknown) => typeof w === 'string').slice(0, 6) : [],
        },
        model: TEMPLATE_ANALYSIS_MODEL,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const lower = message.toLowerCase();
      const status = lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted')
        ? 429
        : lower.includes('403') || lower.includes('api key') || lower.includes('permission_denied')
          ? 403
          : 502;
      res.status(status).json({
        error: status === 429
          ? 'سهمیه تحلیل هوشمند Gemini تمام شده است؛ کمی بعد دوباره تلاش کنید.'
          : status === 403
            ? 'کلید Gemini معتبر نیست یا دسترسی مدل تحلیل فعال نشده است.'
            : 'تحلیل قالب کامل نشد. لطفاً تصویر واضح‌تری انتخاب کنید یا ناحیه‌ها را دستی تنظیم کنید.',
        details: message,
      });
    }
  });

  app.post('/api/reconstruct-poster', async (req: Request, res: Response) => {
    const rawImage = req.body?.imageDataUrl;
    if (typeof rawImage !== 'string') {
      res.status(400).json({ error: 'تصویر نمونه برای بازسازی ارسال نشده است.' });
      return;
    }
    const match = rawImage.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match || match[2].length > 16_000_000) {
      res.status(400).json({ error: 'فرمت تصویر معتبر نیست یا حجم تصویر بیش از حد مجاز است.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(403).json({
        error: 'برای بازسازی هوشمند باید GEMINI_API_KEY را در فایل .env.local وارد کنید. ساخت قالب دستی همچنان در دسترس است.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const prompt = `You are a senior poster art director, visual reverse-engineering specialist, and layout analyst. Inspect this finished poster as a visual reference. We want to rebuild its layout as a NEW editable template, not use the uploaded image as a flattened background.
Return ONLY valid JSON with exactly this structure:
{
  "summary": "Persian summary of the composition and visual style",
  "confidence": 0.0,
  "mood": "short Persian style descriptor",
  "palette": {"background":"#0B1530","primary":"#183B72","secondary":"#E8EDF5","accent":"#F4B82A"},
  "titleRect": {"x":0,"y":0,"width":0,"height":0,"radius":12},
  "photoRects": [{"x":0,"y":0,"width":0,"height":0,"radius":12}],
  "additionalTextRegions": [{"id":"zone-1","label":"Persian semantic label","text":"short replaceable Persian placeholder","x":0,"y":0,"width":0,"height":0,"radius":8,"fontSize":18,"color":"#FFFFFF","bgColor":"transparent","textAlign":"center"}],
  "styleProfile": {"titleFontFamily":"vazirmatn","subtitleFontFamily":"vazirmatn","titleFontSize":38,"subtitleFontSize":18,"titleWeight":900,"subtitleWeight":500,"titleColor":"#FFFFFF","subtitleColor":"#FDE68A","textAlign":"center","lineHeight":1.4,"titleSubtitleGap":8,"verticalOffset":0,"textShadow":"soft","showSubtitle":true},
  "warnings": ["Persian warning if any"]
}
Rules:
- All x,y,width,height coordinates are percentages (0..100), measured from top-left of the full image. Rectangles must remain within the image.
- titleRect is the dominant title/subtitle text block, not the entire header if it contains logos.
- photoRects identify photographic or replaceable illustration regions that a user could replace with their own images. Do NOT include decorative patterns, gradients, logos, text, or tiny icons. Detect at most five, sorted top-to-bottom then left-to-right.
- additionalTextRegions detect separate editable text blocks like date, time, venue, speaker, contact, registration, footer, category label, or short description. Do not duplicate title/subtitle. Detect at most five. Text contents are placeholders, not copied full poster copy.
- Infer four useful hex colors: background, primary, secondary, accent. No CSS names.
- Use only font ids: vazirmatn, lalezar, ibm-plex, rubik, noto-naskh, amiri. textAlign: right, center, left. textShadow: none, soft, strong.
- If the image is not a poster, still give best-effort analysis and explain uncertainty in Persian warnings.
- Do not invent photo areas. If no photo/image area is suitable, return empty photoRects.
- Focus on reusable design geometry and visual hierarchy, not exact text extraction. Keep all explanatory text in Persian.`;

    try {
      const response = await ai.models.generateContent({
        model: TEMPLATE_ANALYSIS_MODEL,
        contents: {
          parts: [
            { inlineData: { data: match[2], mimeType: match[1] } },
            { text: prompt },
          ],
        },
        config: { responseMimeType: 'application/json', temperature: 0.12, maxOutputTokens: 3800 },
      });
      const output = (response.candidates?.[0]?.content?.parts ?? [])
        .map((part) => part.text || '').join('').trim();
      const cleanJson = output.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      const parsed = JSON.parse(cleanJson) as Record<string, any>;
      const clampNumber = (value: unknown, fallback: number, min: number, max: number) => {
        const n = Number(value);
        return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
      };
      const safeRect = (value: any, fallback: { x: number; y: number; width: number; height: number; radius: number }) => {
        const width = clampNumber(value?.width, fallback.width, 4, 96);
        const height = clampNumber(value?.height, fallback.height, 3, 96);
        return {
          x: clampNumber(value?.x, fallback.x, 0, 100 - width),
          y: clampNumber(value?.y, fallback.y, 0, 100 - height),
          width,
          height,
          radius: clampNumber(value?.radius, fallback.radius, 0, 50),
        };
      };
      const palette = parsed.palette && typeof parsed.palette === 'object' ? parsed.palette : {};
      const validHex = (value: unknown, fallback: string) =>
        typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
      const allowedFonts = ['vazirmatn', 'lalezar', 'ibm-plex', 'rubik', 'noto-naskh', 'amiri'];
      const allowedAlign = ['right', 'center', 'left'];
      const style = parsed.styleProfile && typeof parsed.styleProfile === 'object' ? parsed.styleProfile : {};
      const rawPhotos = Array.isArray(parsed.photoRects) ? parsed.photoRects.slice(0, 5) : [];
      const photoRects = rawPhotos.map((rect: any, index: number) => safeRect(rect, {
        x: 8, y: 28 + index * 12, width: 84, height: 10, radius: 12,
      }));
      const additionalTextRegions = Array.isArray(parsed.additionalTextRegions)
        ? parsed.additionalTextRegions.slice(0, 5).map((region: any, index: number) => ({
            ...safeRect(region, { x: 8, y: 84 - index * 8, width: 84, height: 6, radius: 8 }),
            id: typeof region?.id === 'string' ? region.id.slice(0, 40) : `zone-${index + 1}`,
            label: typeof region?.label === 'string' ? region.label.slice(0, 48) : `بخش متنی ${index + 1}`,
            text: typeof region?.text === 'string' ? region.text.slice(0, 120) : `متن بخش ${index + 1}`,
            fontSize: clampNumber(region?.fontSize, 18, 11, 48),
            color: validHex(region?.color, '#FFFFFF'),
            bgColor: typeof region?.bgColor === 'string' && (/^#[0-9a-fA-F]{6}$/.test(region.bgColor) || region.bgColor === 'transparent') ? region.bgColor : 'transparent',
            textAlign: allowedAlign.includes(region?.textAlign) ? region.textAlign : 'center',
          }))
        : [];

      res.json({
        analysis: {
          summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 500) : 'ساختار پوستر تحلیل شد.',
          confidence: clampNumber(parsed.confidence, 0.5, 0, 1),
          mood: typeof parsed.mood === 'string' ? parsed.mood.slice(0, 100) : 'مدرن',
          backgroundColor: validHex(palette.background, '#0B1530'),
          primaryColor: validHex(palette.primary, '#183B72'),
          secondaryColor: validHex(palette.secondary, '#E8EDF5'),
          accentColor: validHex(palette.accent, '#F4B82A'),
          titleRect: safeRect(parsed.titleRect, { x: 8, y: 6, width: 84, height: 17, radius: 12 }),
          photoRects,
          additionalTextRegions,
          styleProfile: {
            titleFontFamily: allowedFonts.includes(style.titleFontFamily) ? style.titleFontFamily : 'vazirmatn',
            subtitleFontFamily: allowedFonts.includes(style.subtitleFontFamily) ? style.subtitleFontFamily : 'vazirmatn',
            titleFontSize: clampNumber(style.titleFontSize, 38, 20, 64),
            subtitleFontSize: clampNumber(style.subtitleFontSize, 18, 12, 36),
            titleWeight: [500, 700, 900].includes(Number(style.titleWeight)) ? Number(style.titleWeight) : 900,
            subtitleWeight: [400, 500, 700].includes(Number(style.subtitleWeight)) ? Number(style.subtitleWeight) : 500,
            titleColor: validHex(style.titleColor, '#FFFFFF'),
            subtitleColor: validHex(style.subtitleColor, '#FDE68A'),
            textAlign: allowedAlign.includes(style.textAlign) ? style.textAlign : 'center',
            lineHeight: clampNumber(style.lineHeight, 1.4, 1, 2.2),
            titleSubtitleGap: clampNumber(style.titleSubtitleGap, 8, 0, 36),
            verticalOffset: clampNumber(style.verticalOffset, 0, -60, 60),
            textShadow: ['none', 'soft', 'strong'].includes(style.textShadow) ? style.textShadow : 'soft',
            showSubtitle: style.showSubtitle !== false,
          },
          warnings: Array.isArray(parsed.warnings)
            ? parsed.warnings.filter((warning: unknown) => typeof warning === 'string').slice(0, 6)
            : [],
        },
        model: TEMPLATE_ANALYSIS_MODEL,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const lower = message.toLowerCase();
      const status = lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted')
        ? 429
        : lower.includes('403') || lower.includes('api key') || lower.includes('permission_denied')
          ? 403
          : 502;
      res.status(status).json({
        error: status === 429
          ? 'سهمیه تحلیل Gemini تمام شده است؛ کمی بعد دوباره تلاش کنید.'
          : status === 403
            ? 'کلید Gemini معتبر نیست یا دسترسی مدل تحلیل فعال نشده است.'
            : 'بازسازی پوستر کامل نشد. تصویر واضح‌تری انتخاب کنید یا از تحلیل قالب خام استفاده کنید.',
        details: message,
      });
    }
  });

  app.post('/api/generate-image', async (req: Request, res: Response) => {
    const validation = validateGenerateImageRequest(req.body ?? {});
    if (validation.ok === false) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(403).json({
        error:
          'کلید API جمینای برای این برنامه تنظیم نشده است. می‌توانید بدون نیاز به کلید API، پوستر کامل را با عکس‌های واقعی کارگاه طراحی و با کیفیت 1K، 2K یا 4K دانلود کنید.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { prompt, imageSize, aspectRatio, referenceImagePaths } = validation.value;

    try {
      const parts: Array<
        { text: string } | { inlineData: { data: string; mimeType: string } }
      > = [];

      for (const refSrc of referenceImagePaths) {
        const cleanRelative = refSrc.replace(/^\/+/, '');
        const fullPath = path.resolve(process.cwd(), 'public', cleanRelative);
        if (fullPath.startsWith(path.resolve(process.cwd(), 'public')) && fs.existsSync(fullPath)) {
          const buffer = fs.readFileSync(fullPath);
          parts.push({
            inlineData: {
              data: buffer.toString('base64'),
              mimeType: 'image/jpeg',
            },
          });
        }
      }

      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio,
            imageSize,
          },
        },
      });

      let imageDataUrl: string | null = null;
      let textOutput = '';

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          textOutput += part.text;
        }
      }

      if (!imageDataUrl) {
        res.status(502).json({
          error: 'مدل تصویری برنگرداند. لطفاً پرامپت را تغییر دهید و دوباره تلاش کنید.',
          details: textOutput || undefined,
        });
        return;
      }

      res.json({
        imageUrl: imageDataUrl,
        model: MODEL_NAME,
        imageSize,
        aspectRatio,
        caption: textOutput || undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const lower = message.toLowerCase();
      const status =
        lower.includes('403') ||
        lower.includes('permission_denied') ||
        lower.includes('billed') ||
        lower.includes('paid') ||
        lower.includes('api key not valid') ||
        lower.includes('api_key_invalid')
          ? 403
          : lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')
            ? 429
            : lower.includes('400') || lower.includes('invalid_argument')
              ? 400
              : 502;

      let userMessage = 'در حال حاضر امکان دریافت تصویر از سرویس Gemini وجود ندارد.';
      if (status === 403) {
        userMessage =
          'مدل gemini-3-pro-image-preview نیازمند کلید API دارای صورت‌حساب فعال (Paid Tier) در بخش Settings > Secrets است. با این حال می‌توانید پوستر کامل را با کیفیت 1K، 2K یا 4K مستقیماً دانلود کنید.';
      } else if (status === 429) {
        userMessage =
          'سهمیه کلید API فعلی تکمیل شده است. برای تولید تصویر با Gemini 3 Pro، کلید دارای صورت‌حساب فعال را در Settings > Secrets بررسی کنید.';
      } else if (status === 400) {
        userMessage = 'درخواست تولید تصویر معتبر نیست یا پرامپت توسط فیلتر ایمنی رد شده است.';
      }

      res.status(status).json({
        error: userMessage,
        details: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
