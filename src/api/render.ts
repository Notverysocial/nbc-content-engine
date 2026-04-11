import express, { Express, Request, Response } from 'express';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { bundle } from '@remotion/bundler';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app: Express = express();
const PORT = process.env.PORT || 3000;

const COMPOSITIONS = [
  'YouTubeSingle',
  'EpisodeIntro',
  'RadioLoop',
  'LiveStreamBG',
  'SocialClip',
];

const COMPOSITION_METADATA: Record<string, { width: number; height: number; fps: number; durationInFrames: number; durationInSeconds: number }> = {
  YouTubeSingle: { width: 1920, height: 1080, fps: 24, durationInFrames: 2880, durationInSeconds: 120 },
  EpisodeIntro: { width: 1920, height: 1080, fps: 24, durationInFrames: 480, durationInSeconds: 20 },
  RadioLoop: { width: 1920, height: 1080, fps: 24, durationInFrames: 720, durationInSeconds: 30 },
  LiveStreamBG: { width: 1920, height: 1080, fps: 24, durationInFrames: 1440, durationInSeconds: 60 },
  SocialClip: { width: 1080, height: 1920, fps: 24, durationInFrames: 360, durationInSeconds: 15 },
};

interface RenderStatus {
  renderId: string;
  composition: string;
  status: 'queued' | 'bundling' | 'rendering' | 'complete' | 'error';
  progress: number;
  startTime: number;
  estimatedCompletionTime?: number;
  outputPath?: string;
  errorMessage?: string;
}

const renderStatusMap = new Map<string, RenderStatus>();

const RENDERS_DIR = '/tmp/renders';
if (!fs.existsSync(RENDERS_DIR)) {
  fs.mkdirSync(RENDERS_DIR, { recursive: true });
  console.log(`[INIT] Created renders directory: ${RENDERS_DIR}`);
}

// Entry point must be index.ts (the file that calls registerRoot)
const getBundleEntryPoint = (): string => {
  const dockerEntry = '/app/src/index.ts';
  const localEntry = path.resolve(__dirname, '../index.ts');
  if (fs.existsSync(dockerEntry)) return dockerEntry;
  if (fs.existsSync(localEntry)) return localEntry;
  throw new Error(`index.ts not found at ${dockerEntry} or ${localEntry}`);
};

app.use(express.json());
app.use('/renders/download', express.static(RENDERS_DIR));
app.use((req: Request, res: Response, next: Function) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

app.get('/', (req: Request, res: Response) => {
  res.json({
    status: 'ok', engine: 'nbc-content-engine', version: '1.0.0', compositions: COMPOSITIONS,
    endpoints: { health: 'GET /', render: 'POST /render', compositions: 'GET /compositions', renderStatus: 'GET /renders/:id/status', downloadRender: 'GET /renders/:id/download' },
  });
});

app.get('/compositions', (req: Request, res: Response) => {
  try {
    const compositions = COMPOSITIONS.map((id) => ({ id, metadata: COMPOSITION_METADATA[id] }));
    res.json({ success: true, count: compositions.length, compositions });
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.get('/renders/:id/status', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const status = renderStatusMap.get(id);
    if (!status) return res.status(404).json({ success: false, error: `Render ${id} not found` });
    res.json({ success: true, renderId: status.renderId, composition: status.composition, status: status.status, progress: status.progress, elapsedTime: Math.round((Date.now() - status.startTime) / 1000), outputPath: status.outputPath, errorMessage: status.errorMessage });
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.get('/renders/:id/download', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const status = renderStatusMap.get(id);
    if (!status) return res.status(404).json({ success: false, error: `Render ${id} not found` });
    if (status.status !== 'complete') return res.status(400).json({ success: false, error: `Render ${id} not complete (status: ${status.status})` });
    if (!status.outputPath || !fs.existsSync(status.outputPath)) return res.status(404).json({ success: false, error: 'Render file not found' });
    res.download(status.outputPath, `${id}.mp4`);
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.post('/render', async (req: Request, res: Response) => {
  const timestamp = new Date().toISOString();
  const renderId = `${req.body.composition || 'unknown'}_${Date.now()}`;
  try {
    const { composition, props = {}, outputFormat = 'mp4' } = req.body;
    if (!composition) return res.status(400).json({ success: false, error: 'Missing: composition' });
    if (!COMPOSITIONS.includes(composition)) return res.status(400).json({ success: false, error: `Unknown: ${composition}` });
    if (!['mp4', 'webm'].includes(outputFormat)) return res.status(400).json({ success: false, error: 'Invalid outputFormat' });

    console.log(`[${timestamp}] [${renderId}] Render: ${composition} ${outputFormat}`);
    const metadata = COMPOSITION_METADATA[composition];
    const outputPath = path.join(RENDERS_DIR, `${renderId}.${outputFormat === 'mp4' ? 'mp4' : 'webm'}`);

    const statusEntry: RenderStatus = { renderId, composition, status: 'queued', progress: 0, startTime: Date.now(), estimatedCompletionTime: Date.now() + metadata.durationInSeconds * 2000 };
    renderStatusMap.set(renderId, statusEntry);

    res.json({ success: true, renderId, message: 'Render queued', composition, outputFormat, props, metadata, statusUrl: `/renders/${renderId}/status`, downloadUrl: `/renders/${renderId}/download` });

    renderInBackground(renderId, composition, props, outputFormat, outputPath, metadata).catch((e) => {
      console.error(`[${renderId}] Background error:`, e);
    });
  } catch (error) {
    const status = renderStatusMap.get(renderId);
    if (status) { status.status = 'error'; status.errorMessage = error instanceof Error ? error.message : 'Unknown'; status.progress = 0; }
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

async function renderInBackground(renderId: string, composition: string, props: Record<string, any>, outputFormat: string, outputPath: string, metadata: Record<string, any>): Promise<void> {
  const timestamp = new Date().toISOString();
  const status = renderStatusMap.get(renderId)!;
  try {
    console.log(`[${renderId}] Starting render`);
    status.status = 'bundling'; status.progress = 10;

    const bundleEntry = getBundleEntryPoint();
    console.log(`[${renderId}] Entry: ${bundleEntry}`);

    const bundled = await bundle({
      entryPoint: bundleEntry,
      webpackOverride: (config) => config,
    });
    console.log(`[${renderId}] Bundled: ${bundled}`);
    status.progress = 30;

    status.status = 'rendering'; status.progress = 40;
    const compositionData = await selectComposition({
      serveUrl: bundled,
      id: composition,
      inputProps: props,
    });
    console.log(`[${renderId}] Composition: ${compositionData.durationInFrames} frames`);
    status.progress = 50;

    const codec = outputFormat === 'mp4' ? 'h264' : 'vp8';
    await renderMedia({
      serveUrl: bundled,
      composition: compositionData,
      outputLocation: outputPath,
      codec,
      concurrency: 4,
      onProgress: (progressData) => {
        const pct = Math.round(progressData.progress * 40) + 50;
        status.progress = Math.min(pct, 90);
        console.log(`[${renderId}] Progress: ${status.progress}%`);
      },
    });

    console.log(`[${renderId}] Render complete: ${outputPath}`);
    if (!fs.existsSync(outputPath)) throw new Error('Output file not created');
    const fileSizeMB = (fs.statSync(outputPath).size / (1024 * 1024)).toFixed(2);
    console.log(`[${renderId}] COMPLETE. Size: ${fileSizeMB} MB`);
    status.status = 'complete'; status.outputPath = outputPath; status.progress = 100;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[${renderId}] FAILED:`, msg);
    status.status = 'error'; status.errorMessage = msg; status.progress = 0;
    try { if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath); } catch (e) {}
    throw error;
  }
}

app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, error: 'Not found', path: req.path });
});

app.use((error: Error, req: Request, res: Response, next: Function) => {
  console.error('Unhandled:', error);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`NBC Content Engine API listening on port ${PORT}`);
  console.log(`Renders: ${RENDERS_DIR}`);
  console.log(`Compositions: ${COMPOSITIONS.join(', ')}`);
});

export default app;

