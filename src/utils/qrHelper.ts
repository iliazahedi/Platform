import QRCode from 'qrcode';

const qrCache = new Map<string, string>();

export async function generateQrDataUrl(
  value: string,
  darkColor = '#0F172A',
  lightColor = '#FFFFFF',
): Promise<string> {
  const safeValue = value.trim() || 'https://icpc.global';
  const cacheKey = `${safeValue}|${darkColor}|${lightColor}`;
  const cached = qrCache.get(cacheKey);
  if (cached) return cached;

  const dataUrl = await QRCode.toDataURL(safeValue, {
    width: 420,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: darkColor,
      light: lightColor === 'transparent' ? '#00000000' : lightColor,
    },
  });
  qrCache.set(cacheKey, dataUrl);
  return dataUrl;
}
