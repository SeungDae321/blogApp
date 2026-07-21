async function searchPexelsVideos(query, { perPage = 8 } = {}) {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    const error = new Error('PEXELS_API_KEY가 설정되지 않았습니다. 직접 업로드를 이용해 주세요.');
    error.status = 503;
    throw error;
  }

  const q = String(query || '').trim();
  if (!q) {
    const error = new Error('검색어를 입력해 주세요.');
    error.status = 400;
    throw error;
  }

  const url = new URL('https://api.pexels.com/videos/search');
  url.searchParams.set('query', q);
  url.searchParams.set('per_page', String(Math.min(15, Math.max(1, perPage))));
  url.searchParams.set('orientation', 'portrait');

  const response = await fetch(url, {
    headers: { Authorization: apiKey },
  });

  if (!response.ok) {
    const error = new Error(`Pexels 검색 실패 (${response.status})`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  const videos = Array.isArray(data.videos) ? data.videos : [];

  return videos
    .map((video) => {
      const files = Array.isArray(video.video_files) ? video.video_files : [];
      const ranked = [...files].sort((a, b) => (b.width || 0) - (a.width || 0));
      const preferred =
        ranked.find((file) => file.width >= 720 && file.file_type?.includes('mp4')) ||
        ranked.find((file) => file.file_type?.includes('mp4')) ||
        ranked[0];

      if (!preferred?.link) return null;

      return {
        id: String(video.id),
        source: 'pexels',
        mediaType: 'video',
        previewUrl: video.image || preferred.link,
        fileUrl: preferred.link,
        width: preferred.width || null,
        height: preferred.height || null,
        duration: video.duration || null,
        photographer: video.user?.name || null,
      };
    })
    .filter(Boolean);
}

module.exports = {
  searchPexelsVideos,
};
