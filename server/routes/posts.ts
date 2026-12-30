import { unlink } from 'node:fs/promises';
import express, { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import twitterText from 'twitter-text';
import { accountsDb } from '../database';
import { PlatformService } from '../services/platformService';

const router = express.Router();
const upload = multer({
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 11,
    fields: 3,
    fieldSize: 64 * 1024,
    parts: 14,
  },
  fileFilter: (_request, _file, callback) => {
    callback(new Error('Media publishing is not available yet.'));
  },
});
const parseUploads = upload.fields([
  { name: 'images', maxCount: 10 },
  { name: 'videos', maxCount: 1 },
]);
const supportedPlatforms = new Set(['linkedin', 'twitter', 'facebook', 'instagram', 'tiktok']);
const textLimits: Record<string, number | null> = {
  linkedin: 3000,
  twitter: 280,
  facebook: null,
  instagram: 2200,
  tiktok: 2200,
};

function readJsonField<T>(value: unknown, fieldName: string): T {
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${fieldName}.`);
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`Invalid ${fieldName}.`);
  }
}

function getUploadedFiles(request: Request): Express.Multer.File[] {
  const files = request.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
  return Object.values(files ?? {}).flat();
}

async function handlePost(request: Request, response: Response) {
  const files = getUploadedFiles(request);
  try {
    const text = request.body.text;
    const platforms = readJsonField<unknown>(request.body.platforms, 'platforms');
    const variants = request.body.textVariants
      ? readJsonField<unknown>(request.body.textVariants, 'textVariants')
      : {};

    if (typeof text !== 'string' || text.length > 10_000) {
      return response.status(400).json({ error: 'Post text must be a string under 10,000 characters.' });
    }
    if (
      !Array.isArray(platforms) ||
      platforms.length === 0 ||
      platforms.length > supportedPlatforms.size ||
      new Set(platforms).size !== platforms.length ||
      !platforms.every((platform) => typeof platform === 'string' && supportedPlatforms.has(platform))
    ) {
      return response.status(400).json({ error: 'Select one or more supported platforms.' });
    }
    if (!variants || typeof variants !== 'object' || Array.isArray(variants)) {
      return response.status(400).json({ error: 'Invalid platform copy variants.' });
    }
    if (files.length > 0) {
      return response.status(400).json({
        error: 'Media publishing is not available yet. Remove attachments to publish text only.',
      });
    }

    const preparedPosts: Array<{ platform: string; text: string; account: ReturnType<typeof accountsDb.findByPlatform>[number] | undefined }> = [];
    for (const platform of platforms) {
      const platformText = (variants as Record<string, unknown>)[platform] ?? text;
      if (typeof platformText !== 'string' || platformText.length > 10_000) {
        return response.status(400).json({ error: `Invalid post text for ${platform}.` });
      }
      if (platform === 'instagram' || platform === 'tiktok') {
        return response.status(501).json({ error: `${platform} publishing is not implemented yet.` });
      }

      const textLength = platform === 'twitter'
        ? twitterText.parseTweet(platformText.normalize('NFC')).weightedLength
        : platformText.length;
      const textLimit = textLimits[platform];
      if (textLimit !== null && textLength > textLimit) {
        return response.status(400).json({ error: `${platform} copy exceeds its ${textLimit}-character limit.` });
      }
      if (!platformText.trim()) {
        return response.status(400).json({ error: `Post text for ${platform} cannot be empty.` });
      }

      preparedPosts.push({
        platform,
        text: platformText,
        account: accountsDb.findByPlatform(platform)[0],
      });
    }

    const results = [];
    for (const { platform, text: platformText, account } of preparedPosts) {
      if (!account) {
        results.push({ success: false, platform, error: 'Account not authenticated.' });
        continue;
      }

      results.push(
        await PlatformService.postToPlatform(platform, account, {
          text: platformText,
          images: [],
          videos: [],
        })
      );
    }

    return response.json({ results });
  } catch (error) {
    console.error('Post request failed:', error);
    const message = error instanceof Error ? error.message : 'Invalid post request.';
    return response.status(400).json({ error: message });
  } finally {
    await Promise.all(
      files.map((file) => unlink(file.path).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') {
          console.error('Failed to remove temporary upload:', error);
        }
      }))
    );
  }
}

router.post('/post', (request: Request, response: Response, next: NextFunction) => {
  parseUploads(request, response, (error) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Each upload must be 25 MB or smaller.'
        : 'The request exceeds the allowed upload limits.';
      return response.status(400).json({ error: message });
    }
    if (error instanceof Error && error.message === 'Media publishing is not available yet.') {
      return response.status(400).json({ error: error.message });
    }
    if (error) return next(error);
    void handlePost(request, response);
  });
});

export default router;
