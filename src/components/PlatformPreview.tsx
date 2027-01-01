import { useEffect, useRef, useState } from 'react';
import { AuthenticatedAccount, PlatformValidation, PostContent, SocialPlatform } from '../types';
import { PLATFORMS } from '../constants/platforms';

interface PlatformPreviewProps {
  platform: SocialPlatform;
  account?: AuthenticatedAccount;
  content: PostContent;
  text: string;
  isCustomized: boolean;
  isSelected: boolean;
  validation: PlatformValidation;
  onClose: () => void;
  onCustomize: () => void;
}

function MediaThumbnail({ file }: { file: File }) {
  const [source, setSource] = useState('');
  const isVideo = file.type.startsWith('video/');

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setSource(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return isVideo
    ? <video className="preview-thumbnail" src={source} controls aria-label={`Preview ${file.name}`} />
    : <img className="preview-thumbnail" src={source} alt={file.name} />;
}

export default function PlatformPreview({
  platform,
  account,
  content,
  text,
  isCustomized,
  isSelected,
  validation,
  onClose,
  onCustomize,
}: PlatformPreviewProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const platformConfig = PLATFORMS[platform];
  const media = [...content.images, ...content.videos];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      className="preview-dialog"
      ref={dialogRef}
      aria-labelledby="preview-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="preview-header">
        <span className="preview-platform-icon">{platformConfig.icon}</span>
        <div>
          <span className="section-kicker">POST PREVIEW</span>
          <h2 id="preview-title">{platformConfig.name}</h2>
        </div>
        <button className="preview-close" type="button" aria-label="Close preview" onClick={onClose}>×</button>
      </header>

      <div className="preview-body">
        <div className={`preview-status ${validation.isValid ? 'preview-status-ready' : 'preview-status-attention'}`}>
          <span aria-hidden="true">{validation.isValid ? '✓' : '!'}</span>
          {validation.isValid ? 'Copy passes current checks' : 'Review before publishing'}
          <span className="preview-copy-source">{isCustomized ? 'Custom copy' : 'Shared copy'}</span>
        </div>

        <article className="social-post-card">
          <header className="social-post-author">
            <span className="social-post-avatar">{(account?.username || 'P').slice(0, 1).toUpperCase()}</span>
            <div>
              <strong>{account?.username || 'Your account'}</strong>
              <span>Preview · {platformConfig.name}</span>
            </div>
            <span className="social-post-network">{platformConfig.icon}</span>
          </header>
          <p className="social-post-copy">
            {text.trim() || <span className="preview-placeholder">Your post copy will appear here.</span>}
          </p>
          {media.length > 0 && (
            <>
              <div className="preview-media-grid">
                {media.map((file, index) => (
                  <MediaThumbnail file={file} key={`${file.name}-${file.lastModified}-${index}`} />
                ))}
              </div>
              <p className="preview-media-note">Media is shown for preview only and will not be published yet.</p>
            </>
          )}
        </article>

        {(validation.errors.length > 0 || validation.warnings.length > 0) && (
          <div className="preview-validation">
            {validation.errors.map((error) => <p key={error}>{error}</p>)}
            {validation.warnings.map((warning) => <p key={warning}>{warning}</p>)}
          </div>
        )}
      </div>

      <footer className="preview-footer">
        <button className="secondary-button" type="button" onClick={onClose}>Close</button>
        <button className="publish-button" type="button" onClick={onCustomize}>
          {isSelected ? 'Edit channel copy' : 'Add channel & edit copy'}
        </button>
      </footer>
    </dialog>
  );
}
