import { useEffect, useRef, useState } from 'react';
import twitterText from 'twitter-text';
import { PostContent, SocialPlatform } from '../types';
import { PLATFORMS } from '../constants/platforms';

interface ContentEditorProps {
  content: PostContent;
  text: string;
  onTextChange: (text: string) => void;
  onChange: (content: PostContent) => void;
  selectedPlatforms: SocialPlatform[];
  activePlatform: SocialPlatform | null;
}

function MediaPreview({ file, isVideo }: { file: File; isVideo: boolean }) {
  const [source, setSource] = useState('');

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setSource(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (isVideo) {
    return <video src={source} controls aria-label={`Preview ${file.name}`} />;
  }
  return <img src={source} alt={file.name} />;
}

export default function ContentEditor({
  content,
  text,
  onTextChange,
  onChange,
  selectedPlatforms,
  activePlatform,
}: ContentEditorProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const activeConfig = activePlatform ? PLATFORMS[activePlatform] : null;
  const textCount = activePlatform === 'twitter'
    ? twitterText.parseTweet(text.normalize('NFC')).weightedLength
    : text.length;

  function updateMedia(files: File[], mediaType: 'images' | 'videos') {
    onChange({ ...content, [mediaType]: [...content[mediaType], ...files] });
  }

  function removeMedia(mediaType: 'images' | 'videos', index: number) {
    onChange({
      ...content,
      [mediaType]: content[mediaType].filter((_, itemIndex) => itemIndex !== index),
    });
  }

  return (
    <div className="content-editor">
      <label className="editor-label" htmlFor="post-text">
        Post text
        <span>{activeConfig ? `Optimized for ${activeConfig.name}` : 'Shared across channels'}</span>
      </label>
      <textarea
        id="post-text"
        className="text-input"
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        placeholder="Share an idea, announcement, or story…"
        rows={8}
      />
      <div className={`char-count ${activeConfig?.maxTextLength && textCount > activeConfig.maxTextLength ? 'over-limit' : ''}`}>
        <span>{activePlatform === 'twitter' ? 'X weighted characters' : 'Characters'}</span>
        <strong>
          {textCount.toLocaleString()}
          {activeConfig?.maxTextLength ? ` / ${activeConfig.maxTextLength.toLocaleString()}` : ''}
        </strong>
      </div>
      {activeConfig?.maxTextLength && textCount > activeConfig.maxTextLength && (
        <p className="limit-message" role="alert">
          This version is over the {activeConfig.name} limit. Shorten it before publishing; your copy won’t be cut automatically.
        </p>
      )}

      <div className="media-toolbar">
        <div>
          <strong>Media</strong>
          <span>Add media to preview. Media publishing is not available yet.</span>
        </div>
        <div className="media-actions">
          <button className="secondary-button" type="button" onClick={() => imageInputRef.current?.click()}>
            <span aria-hidden="true">▧</span> Add images
          </button>
          <button className="secondary-button" type="button" onClick={() => videoInputRef.current?.click()}>
            <span aria-hidden="true">▷</span> Add video
          </button>
          <input
            ref={imageInputRef}
            className="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            onChange={(event) => {
              updateMedia(Array.from(event.target.files ?? []), 'images');
              event.target.value = '';
            }}
            aria-label="Choose images"
          />
          <input
            ref={videoInputRef}
            className="visually-hidden"
            type="file"
            accept="video/*"
            multiple
            onChange={(event) => {
              updateMedia(Array.from(event.target.files ?? []), 'videos');
              event.target.value = '';
            }}
            aria-label="Choose videos"
          />
        </div>
      </div>

      {(content.images.length > 0 || content.videos.length > 0) && (
        <div className="media-grid" aria-label="Attached media">
          {content.images.map((image, index) => (
            <div className="media-item" key={`${image.name}-${image.lastModified}-${index}`}>
              <MediaPreview file={image} isVideo={false} />
              <button
                className="media-remove"
                type="button"
                onClick={() => removeMedia('images', index)}
                aria-label={`Remove ${image.name}`}
              >
                ×
              </button>
              <span className="media-name">{image.name}</span>
            </div>
          ))}
          {content.videos.map((video, index) => (
            <div className="media-item" key={`${video.name}-${video.lastModified}-${index}`}>
              <MediaPreview file={video} isVideo />
              <button
                className="media-remove"
                type="button"
                onClick={() => removeMedia('videos', index)}
                aria-label={`Remove ${video.name}`}
              >
                ×
              </button>
              <span className="media-name">{video.name}</span>
            </div>
          ))}
        </div>
      )}

      <div className="editor-hint">
        <span aria-hidden="true">ⓘ</span>
        Select a channel to customize its copy. Media attachments are preview-only and won’t be uploaded.
      </div>
      {selectedPlatforms.length === 0 && (
        <div className="editor-hint">Connect and select a channel to see platform-specific checks.</div>
      )}
    </div>
  );
}
