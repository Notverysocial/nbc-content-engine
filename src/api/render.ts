import express, { Express, Request, Response } from 'express';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { bundle } from '@remotion/bundler';
import fs from 'fs';
import path from 'path';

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

// Middleware
app.use(express.json());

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
  });
});

// Render endpoint
app.post('/render', async (req: Request, res: Response) => {
  try {
    const { composition, props, outputFormat = 'mp4' } = req.body;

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

    // Log render request
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] Render request: composition=${composition}, outputFormat=${outputFormat}`);
    console.log(`[${timestamp}] Props: ${JSON.stringify(props, null, 2)}`);

    // TODO: Implement actual rendering
    // For now, return a "render queued" response
    const metadata = COMPOSITION_METADATA[composition];
    const renderId = `${composition}_${Date.now()}`;

    res.json({
      success: true,
      renderQueued: true,
      renderId,
      message: 'Render queued for processing',
      composition,
      outputFormat,
      props,
      metadata,
      estimatedDuration: `${metadata.durationInSeconds}s at ${metadata.fps}fps`,
    });

    console.log(`[${timestamp}] Render queued with ID: ${renderId}`);
  } catch (error) {
    console.error('Error in /render endpoint:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    });
  }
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
  console.log(`Available compositions: ${COMPOSITIONS.join(', ')}`);
});

export default app;
