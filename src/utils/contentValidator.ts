import { PostContent, PlatformValidation, SocialPlatform } from '../types';
import { PLATFORMS } from '../constants/platforms';
import twitterText from 'twitter-text';

export function validateContentForPlatform(
  content: PostContent,
  platformId: SocialPlatform
): PlatformValidation {
  const platform = PLATFORMS[platformId];
  const validation: PlatformValidation = {
    platform: platformId,
    isValid: true,
    warnings: [],
    errors: [],
  };

  if (!content.text.trim()) {
    validation.errors.push('Add text before publishing. Media-only publishing is not available yet.');
    validation.isValid = false;
  }

  if (content.images.length || content.videos.length) {
    validation.errors.push('Media publishing is not available yet. Remove attachments to publish text only.');
    validation.isValid = false;
  }

  if (platformId === 'instagram' || platformId === 'tiktok') {
    validation.errors.push(`${platform.name} publishing is not implemented yet.`);
    validation.isValid = false;
  }

  const textLength = platformId === 'twitter'
    ? twitterText.parseTweet(content.text.normalize('NFC')).weightedLength
    : content.text.length;

  if (platform.maxTextLength && textLength > platform.maxTextLength) {
    validation.errors.push(
      platform.requiresThreading
        ? `This copy is ${textLength - platform.maxTextLength} weighted characters over the ${platform.name} limit. Shorten it before publishing; thread publishing is not available yet.`
        : `Text exceeds the ${platform.name} limit by ${textLength - platform.maxTextLength} characters.`
    );
    validation.isValid = false;
  }

  // Check video support
  if (content.videos.length > 0 && !platform.supportsVideo) {
    validation.errors.push(`${platform.name} does not support video posts`);
    validation.isValid = false;
  }

  // Check image support
  if (content.images.length > 0 && !platform.supportsImages) {
    validation.errors.push(`${platform.name} does not support image posts`);
    validation.isValid = false;
  }

  // Check video count
  if (platform.maxVideos !== null && content.videos.length > platform.maxVideos) {
    validation.errors.push(
      `${platform.name} supports maximum ${platform.maxVideos} video(s)`
    );
    validation.isValid = false;
  }

  // Refuse to publish instead of silently dropping media.
  if (platform.maxImages !== null && content.images.length > platform.maxImages) {
    validation.errors.push(
      `${platform.name} supports a maximum of ${platform.maxImages} image(s). Remove extra media before publishing.`
    );
    validation.isValid = false;
  }

  // Check media combination rules (e.g., LinkedIn: video OR images, not both)
  if (!platform.canCombineMedia) {
    if (content.videos.length > 0 && content.images.length > 0) {
      validation.errors.push(
        `${platform.name} cannot combine images and videos in the same post. Remove one media type before publishing.`
      );
      validation.isValid = false;
    }
  }

  return validation;
}

