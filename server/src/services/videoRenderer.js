const fs = require('fs/promises');
const fsSync = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const OpenAI = require('openai');

const execFileAsync = promisify(execFile);

const ROOT = path.join(__dirname, '../..');
const STORAGE_DIR = path.join(ROOT, 'storage');
const VIDEO_DIR = path.join(STORAGE_DIR, 'videos');
const ASSET_DIR = path.join(STORAGE_DIR, 'assets');
const TMP_DIR = path.join(STORAGE_DIR, 'tmp');
const FONT_DIR = path.join(ROOT, 'assets/fonts');

const FONT_CANDIDATES = [
  path.join(FONT_DIR, 'NotoSansCJKkr-Regular.otf'),
  path.join(FONT_DIR, 'wqy-microhei.ttc'),
  '/usr/share/fonts/truetype/wqy/wqy-microhei.ttc',
  '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
];

function ensureDirs() {
  for (const dir of [STORAGE_DIR, VIDEO_DIR, ASSET_DIR, TMP_DIR, FONT_DIR]) {
    fsSync.mkdirSync(dir, { recursive: true });
  }
}

function resolveFontPath() {
  for (const candidate of FONT_CANDIDATES) {
    if (fsSync.existsSync(candidate)) return candidate;
  }
  const error = new Error('한글 자막용 폰트를 찾을 수 없습니다.');
  error.status = 500;
  throw error;
}

function escapeDrawtext(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%')
    .replace(/\n/g, ' ');
}

/**
 * Build timed narration/caption segments from an approved script.
 */
function buildVideoSegments(script) {
  if (!script?.hook || !Array.isArray(script.beats) || !script.cta) {
    const error = new Error('영상 생성에 필요한 스크립트가 없습니다.');
    error.status = 400;
    throw error;
  }

  const segments = [
    { key: 'hook', narration: script.hook, caption: script.hook },
    ...script.beats.map((beat, index) => ({
      key: `beat-${beat.order || index + 1}`,
      narration: beat.narration,
      caption: beat.onScreen || beat.narration,
    })),
    { key: 'cta', narration: script.cta, caption: script.cta },
  ];

  return segments.filter((item) => item.narration && item.narration.trim());
}

async function synthesizeSegmentAudio(client, text, outPath, model, voice) {
  const response = await client.audio.speech.create({
    model,
    voice,
    input: text,
    response_format: 'mp3',
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(outPath, buffer);
}

async function probeDurationSeconds(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  const duration = Number(stdout.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Could not probe duration for ${filePath}`);
  }
  return duration;
}

async function concatMp3Files(inputPaths, outputPath) {
  const listPath = `${outputPath}.txt`;
  const listBody = inputPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n');
  await fs.writeFile(listPath, listBody, 'utf8');
  await execFileAsync('ffmpeg', [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    listPath,
    '-c',
    'copy',
    outputPath,
  ]);
  await fs.unlink(listPath).catch(() => {});
}

function buildDrawtextFilters(timedSegments, fontPath) {
  const escapedFont = escapeDrawtext(fontPath);
  return timedSegments
    .map((segment) => {
      const text = escapeDrawtext(segment.caption);
      const start = segment.start.toFixed(3);
      const end = segment.end.toFixed(3);
      // Tip format: captions sit in the lower third for B-roll readability.
      return (
        `drawtext=fontfile='${escapedFont}':` +
        `text='${text}':` +
        `fontsize=58:fontcolor=white:borderw=3:bordercolor=black@0.7:` +
        `line_spacing=10:` +
        `x=(w-text_w)/2:y=h*0.72-text_h/2:` +
        `enable='between(t\\,${start}\\,${end})'`
      );
    })
    .join(',');
}

async function resolveAssetLocalPath(asset, workDir) {
  if (!asset) {
    const error = new Error('배경 에셋이 없습니다.');
    error.status = 400;
    throw error;
  }

  if (asset.source === 'upload' && asset.fileName) {
    const localPath = path.join(ASSET_DIR, asset.fileName);
    if (!fsSync.existsSync(localPath)) {
      const error = new Error('업로드된 에셋 파일을 찾을 수 없습니다.');
      error.status = 400;
      throw error;
    }
    return localPath;
  }

  const remoteUrl = asset.fileUrl;
  if (!remoteUrl || remoteUrl.startsWith('/media/')) {
    // Local media URL for upload-style assets without fileName edge case
    if (asset.fileName) {
      return path.join(ASSET_DIR, asset.fileName);
    }
    const error = new Error('에셋 파일 경로가 올바르지 않습니다.');
    error.status = 400;
    throw error;
  }

  const ext = asset.mediaType === 'image' ? '.jpg' : '.mp4';
  const localPath = path.join(workDir, `broll-source${ext}`);
  const response = await fetch(remoteUrl);
  if (!response.ok) {
    const error = new Error('배경 에셋을 다운로드하지 못했습니다.');
    error.status = 502;
    throw error;
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(localPath, buffer);
  return localPath;
}

async function renderWithFfmpeg({
  audioPath,
  brollPath,
  mediaType,
  outputPath,
  durationSeconds,
  timedSegments,
  fontPath,
}) {
  const titleFilter =
    `drawtext=fontfile='${escapeDrawtext(fontPath)}':` +
    `text='Framecast':fontsize=34:fontcolor=0x2ec4b6:` +
    `x=64:y=96`;

  const captionFilters = buildDrawtextFilters(timedSegments, fontPath);
  const overlays = [titleFilter, captionFilters].filter(Boolean).join(',');

  const scaleCrop =
    'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30';

  const filterComplex = `[0:v]${scaleCrop}[bg];[bg]${overlays}[vout]`;

  const inputArgs =
    mediaType === 'image'
      ? ['-loop', '1', '-framerate', '30', '-i', brollPath, '-i', audioPath]
      : ['-stream_loop', '-1', '-i', brollPath, '-i', audioPath];

  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      ...inputArgs,
      '-filter_complex',
      filterComplex,
      '-map',
      '[vout]',
      '-map',
      '1:a:0',
      '-t',
      durationSeconds.toFixed(3),
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-shortest',
      '-movflags',
      '+faststart',
      outputPath,
    ],
    { maxBuffer: 20 * 1024 * 1024 }
  );
}

/**
 * Render a 9:16 tip-style MP4 from script + selected B-roll asset.
 */
async function renderVideoFromScript({ sessionId, script, asset, version }) {
  ensureDirs();

  if (!process.env.OPENAI_API_KEY) {
    const error = new Error('영상 생성을 위해 OPENAI_API_KEY가 필요합니다.');
    error.status = 500;
    throw error;
  }

  const segments = buildVideoSegments(script);
  const model = process.env.OPENAI_TTS_MODEL || 'tts-1';
  const voice = process.env.OPENAI_TTS_VOICE || 'nova';
  const fontPath = resolveFontPath();
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const workDir = path.join(TMP_DIR, `${sessionId}-v${version}-${Date.now()}`);
  await fs.mkdir(workDir, { recursive: true });

  const segmentAudioPaths = [];
  const timedSegments = [];
  let cursor = 0;

  try {
    for (let i = 0; i < segments.length; i += 1) {
      const segment = segments[i];
      const audioPath = path.join(workDir, `${String(i).padStart(2, '0')}-${segment.key}.mp3`);
      await synthesizeSegmentAudio(client, segment.narration, audioPath, model, voice);
      const duration = await probeDurationSeconds(audioPath);
      timedSegments.push({
        ...segment,
        start: cursor,
        end: cursor + duration,
        duration,
      });
      cursor += duration;
      segmentAudioPaths.push(audioPath);
    }

    const concatPath = path.join(workDir, 'narration.mp3');
    await concatMp3Files(segmentAudioPaths, concatPath);

    const brollPath = await resolveAssetLocalPath(asset, workDir);
    const mediaType = asset.mediaType === 'image' ? 'image' : 'video';

    const fileName = `${sessionId}-v${version}.mp4`;
    const outputPath = path.join(VIDEO_DIR, fileName);
    await renderWithFfmpeg({
      audioPath: concatPath,
      brollPath,
      mediaType,
      outputPath,
      durationSeconds: cursor,
      timedSegments,
      fontPath,
    });

    return {
      version,
      status: 'draft',
      fileName,
      url: `/media/videos/${fileName}`,
      durationSeconds: Math.round(cursor * 10) / 10,
      voice,
    };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

module.exports = {
  buildVideoSegments,
  renderVideoFromScript,
  ensureDirs,
  VIDEO_DIR,
  ASSET_DIR,
};
