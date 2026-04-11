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

// Registered NBC compositions
const COMPOSITIONS = [
  'YouTubeSingle',
  'EpisodeIntro',
  'RadioLoop',
  'LiveStreamBG',
  'SocialClip',
];

// Composition metadata
const COMPOSITION_METADATA: Record<
  string,
  {
    width: number;
    height: number;
    fps: number;
    durationInFrames: number;
    durationInSeconds: number;
  }
> = {
  YouTubeSingle: {
    width: 1920,
    height: 1080,
    fps: 24,
    durationInFrames: 2880,
    durationInSeconds: 120,
  },
  EpisodeIntro: {
    width: 1920,
    height: 1080,
    fps: 24,
    durationInFrames: 480,
    durationInSeconds: 20,
  },
  RadioLoop: {
    width: 1920,
    height: 1080,
    fps: 24,
    durationInFrames: 720,
    durationInSeconds: 30,
  },
  LiveStreamBG: {
    width: 1920,
    height: 1080,
    fps: 24,
    durationInFrames: 1440,
    durationInSeconds: 60,
  },
  SocialClip: {
    width: 1080,
    height: 1920,
    fps: 24,
    durationInFrames: 360,
    durationInSeconds: 15,
  },
};

// In-memory render status tracking
interface RenderStatus {
  renderId: string;
  composition: string;
  status: 'queued' | 'bundling' | 'rendering' | 'complete' | 'error';
  progress: number; // 0-100
  startTime: number;
  estimatedCompletionTime?: number;
  outputPath?: string;
  errorMessage?: string;
}

const renderStatusMap = new Map<string, RenderStatus>();

// Ensure /tmp/renders directory exists
const RENDERS_DIR = '/tmp/renders';
if (!fs.existsSync(RENDERS_DIR)) {
  fs.mkdirSync(RENDERS_DIR, { recursive: true });
  console.log(`[INIT] Created renders directory: ${RENDERS_DIR}`);
}

// Determine bundle entry point
const getBundleEntryPoint = (): string => {
  // In Docker, source files are at /app/src/
  // During local development with tsc, they're at src/
  const dockerEntry = '/app/src/Root.tsx';
  const localEntry = path.resolve(__dirname, '../Root.tsx');

  if (fs.existsSync(dockerEntry)) {
    return dockerEntry;
  } else if (fs.existsSync(localEntry)) {
    return localEntry;
  } else {
    throw new Error(`Root.tsx not found at ${dockerEntry} or ${localEntry}`);
  }
};

// Middleware
app.use(express.json());

// Serve static files from /tmp/renders
app.use('/renders/download', express.static(RENDERS_DIR));

// CORS headers
app.use((req: Request, res: Response, next: Function) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Health check endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    engine: 'nbc-content-engine',
    version: '1.0.0',
    compositions: COMPOSITIONS,
    endpoints: {
      health: 'GET /',
      render: 'POST /render',
      compositions: 'GET /compositions',
      renderStatus: 'GET /renders/:id/status',
      downloadRender: 'GET /renders/:id/download',
    },
  });
});

// Compositions list endpoint
app.get('/compositions', (req: Request, res: Response) => {
  try {
    const compositions = COMPOSITIONS.map((id) => ({
      id,
      metadata: COMPOSITION_METADATA[id],
    }));

    res.json({
      success: true,
      count: compositions.length,
      compositions,
    });
  } catch (error) {
    console.error('Error in /compositions endpoint:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    });
  }
});

// Render status endpoint
app.get('/renders/:id/status', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const status = renderStatusMap.get(id);

    if (!status) {
      return res.status(404).json({
        success: false,
        error: `Render with ID ${id} not found`,
      });
    }

    res.json({
      success: true,
      renderId: status.renderId,
      composition: status.composition,
      status: status.status,
      progress: status.progress,
      elapsedTime: Math.round((Date.now() - status.startTime) / 1000),
      estimatedCompletionTime: status.estimatedCompletionTime,
      outputPath: status.outputPath,
      errorMessage: status.errorMessage,
    });
  } catch (error) {
    console.error('Error in /renders/:id/status endpoint:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    });
  }
});

// Download completed render endpoint
app.get('/renders/:id/download', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const status = renderStatusMap.get(id);

    if (!status) {
      return res.status(404).json({
        success: false,
        error: `Render with ID ${id} not found`,
      });
    }

    if (status.status !== 'complete') {
      return res.status(400).json({
        success: false,
        error: `Render ${id} is not complete (status: ${status.status})`,
      });
    }

    if (!status.outputPath || !fs.existsSync(status.outputPath)) {
      return res.status(404).json({
        success: false,
        error: `Render file not found at ${status.outputPath}`,
      });
    }

    const fileName = `${id}.mp4`;
    res.download(status.outputPath, fileName, (err) => {
      if (err) {
        console.error(`Error downloading render ${id}:`, err);
      }
    });
  } catch (error) {
    console.error('Error in /renders/:id/download endpoint:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    });
  }
});

// Main render endpoint
app.post('/render', async (req: Request, res: Response) => {
  const timestamp = new Date().toISOString();
  const renderId = `${req.body.composition || 'unknown'}_${Date.now()}`;

  try {
    const { composition, props = {}, outputFormat = 'mp4' } = req.body;

    // Validation
    if (!composition) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: composition',
      });
    }

    if (!COMPOSITIONS.includes(composition)) {
      return res.status(400).json({
        success: false,
        error: `Unknown composition: ${composition}. Available: ${COMPOSITIONS.join(', ')}`,
      });
    }

    if (!['mp4', 'webm'].includes(outputFormat)) {
      return res.status(400).json({
        success: false,
        error: `Invalid outputFormat: ${outputFormat}. Must be 'mp4' or 'webm'`,
      });
    }

    if (typeof props !== 'object' || props === null) {
      return res.status(400).json({
        success: false,
        error: 'Props must be an object',
      });
    }

    console.log(`[${timestamp}] [${renderId}] Render request received: composition=${composition}, outputFormat=${outputFormat}`);
    console.log(`[${timestamp}] [${renderId}] Props: ${JSON.stringify(props)}`);

    const metadata = COMPOSITION_METADATA[composition];
    const outputPath = path.join(RENDERS_DIR, `${renderId}.${outputFormat === 'mp4' ? 'mp4' : 'webm'}`);

    // Initialize render status
    const statusEntry: RenderStatus = {
      renderId,
      composition,
      status: 'queued',
      progress: 0,
      startTime: Date.now(),
      estimatedCompletionTime: Date.now() + metadata.durationInSeconds * 1000 * 2,
    };
    renderStatusMap.set(renderId, statusEntry);

    // Respond immediately with render queued status
    res.json({
      success: true,
      renderId,
      message: 'Render queued for processing',
      composition,
      outputFormat,
      props,
      metadata,
      estimatedDuration: `${metadata.durationInSeconds}s at ${metadata.fps}fps`,
      statusUrl: `/renders/${renderId}/status`,
      downloadUrl: `/renders/${renderId}/download`,
    });

    // Start async rendering in background
    renderInBackground(
      renderId,
      composition,
      props,
      outputFormat,
      outputPath,
      metadata
    ).catch((error) => {
      console.error(`[${timestamp}] [${renderId}] Background render error:`, error);
    });
  } catch (error) {
    console.error(`[${timestamp}] [${renderId}] Error in /render endpoint:`, error);

    // Update status with error
    const status = renderStatusMap.get(renderId);
    if (status) {
      status.status = 'error';
      status.errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      status.progress = 0;
    }

    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    });
  }
});

// Background rendering function
async function renderInBackground(
  renderId: string,
  composition: string,
  props: Record<string, any>,
  outputFormat: string,
  outputPath: string,
  metadata: Record<string, any>
): Promise<void> {
  const timestamp = new Date().toISOString();
  const status = renderStatusMap.get(renderId)!;

  try {
    console.log(`[${timestamp}] [${renderId}] Starting background render process`);

    // Step 1: Bundle the Remotion project
    console.log(`[${timestamp}] [${renderId}] Status: bundling - Bundling Remotion project...`);
    status.status = 'bundling';
    status.progress = 10;

    const bundleEntry = getBundleEntryPoint();
    console.log(`[${timestamp}] [${renderId}] Bundle entry point: ${bundleEntry}`);

    const bundled = await bundle(bundleEntry, {
      webpackOverride: (config) => {
        console.log(`[${timestamp}] [${renderId}] Webpack config applied`);
        return config;
      },
    });

    console.log(`[${timestamp}] [${renderId}] Bundling complete. Output: ${bundled}`);
    status.progress = 30;

    // Step 2: Select composition
    console.log(`[${timestamp}] [${renderId}] Status: rendering - Selecting composition ${composition}...`);
    status.status = 'rendering';
    status.progress = 40;

    const compositionData = await selectComposition({
      serveUrl: bundled,
      compositionId: composition,
      inputProps: props,
    });

    console.log(`[${timestamp}] [${renderId}] Composition selected. Duration: ${compositionData.durationInFrames} frames`);
    status.progress = 50;

    // Step 3: Render to MP4 or WebM
    console.log(`[${timestamp}] [${renderId}] Starting media render to ${outputFormat.toUpperCase()}...`);

    const codec = outputFormat === 'mp4' ? 'h264' : 'vp8';
    const muxCodec = outputFormat === 'mp4' ? 'h264' : 'vp8';

    await renderMedia({
      serveUrl: bundled,
      composition: compositionData,
      outputLocation: outputPath,
      codec,
      muxCodec: muxCodec as any,
      concurrency: 4,
      onProgress: (progressData) => {
        const percentComplete = Math.round((progressData.renderedFrames / progressData.totalFrames) * 40) + 50;
        status.progress = Math.min(percentComplete, 90);
        console.log(`[${timestamp}] [${renderId}] Render progress: ${status.progress}% (${progressData.renderedFrames}/${progressData.totalFrames} frames)`);
      },
    });

    console.log(`[${timestamp}] [${renderId}] Media render complete. Output: ${outputPath}`);
    status.progress = 100;

    // Step 4: Verify output file exists and get size
    if (!fs.existsSync(outputPath)) {
      throw new Error(`Output file not created at ${outputPath}`);
    }

    const fileStats = fs.statSync(outputPath);
    const fileSizeMB = (fileStats.size / (1024 * 1024)).toFixed(2);

    console.log(`[${timestamp}] [${renderId}] Render COMPLETE. File size: ${fileSizeMB} MB`);

    // Update status
    status.status = 'complete';
    status.outputPath = outputPath;
    status.progress = 100;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    console.error(`[${timestamp}] [${renderId}] Render FAILED:`, errorMessage);
    console.error(error);

    status.status = 'error';
    status.errorMessage = errorMessage;
    status.progress = 0;

    // Clean up partial output if it exists
    try {
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
        console.log(`[${timestamp}] [${renderId}] Cleaned up partial output file`);
      }
    } catch (cleanupError) {
      console.error(`[${timestamp}] [${renderId}] Error cleaning up partial output:`, cleanupError);
    }

    throw error;
  }
}

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    path: req.path,
  });
});

// Error handler
app.use((error: Error, req: Request, res: Response, next: Function) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`NBC Content Engine API listening on port ${PORT}`);
  console.log(`Health check: GET http://localhost:${PORT}/`);
  console.log(`Renders directory: ${RENDERS_DIR}`);
  console.log(`Available compositions: ${COMPOSITIONS.join(', ')}`);
});

export default app;

