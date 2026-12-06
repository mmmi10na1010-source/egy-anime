export function normalizeImageUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  const gDriveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gDriveMatch && gDriveMatch[1]) {
    return `https://drive.google.com/uc?export=view&id=${gDriveMatch[1]}`;
  }

  if (trimmed.includes('dropbox.com') && trimmed.includes('dl=0')) {
    return trimmed.replace('dl=0', 'raw=1');
  }

  return trimmed;
}

export function isHtmlViewerImageUrl(url: string): { isViewer: boolean; reason?: string; directHint?: string } {
  if (!url) return { isViewer: false };
  const trimmed = url.trim();

  if (/^https?:\/\/ibb\.co\/[a-zA-Z0-9]+/i.test(trimmed)) {
    return {
      isViewer: true,
      reason: 'رابط صفحة معاينة وليس رابط مباشر للصورة',
      directHint: 'على موقع ImgBB: اضغط كليك يمين على الصورة واختر "نسخ عنوان الصورة" (Copy Image Address) بحيث يبدأ الرابط بـ https://i.ibb.co/'
    };
  }

  return { isViewer: false };
}

export function getLatestEpisodeNumber(item: { type: string; seasons?: { episodes?: { episodeNumber?: number }[] }[] }): number | null {
  if (item.type !== 'series' || !item.seasons || item.seasons.length === 0) {
    return null;
  }
  let maxEp = 0;
  for (const season of item.seasons) {
    if (season.episodes && season.episodes.length > 0) {
      for (const ep of season.episodes) {
        if (typeof ep.episodeNumber === 'number' && ep.episodeNumber > maxEp) {
          maxEp = ep.episodeNumber;
        }
      }
    }
  }
  return maxEp > 0 ? maxEp : null;
}
