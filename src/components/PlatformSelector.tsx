import { CSSProperties } from 'react';
import { AuthenticatedAccount, SocialPlatform } from '../types';
import { PLATFORMS, PLATFORM_LIST } from '../constants/platforms';

interface PlatformSelectorProps {
  selectedPlatforms: SocialPlatform[];
  authenticatedAccounts: AuthenticatedAccount[];
  onPlatformToggle: (platform: SocialPlatform) => void;
  onAuthenticate: (platform: SocialPlatform) => void;
  onPreview: (platform: SocialPlatform) => void;
}

export default function PlatformSelector({
  selectedPlatforms,
  authenticatedAccounts,
  onPlatformToggle,
  onAuthenticate,
  onPreview,
}: PlatformSelectorProps) {
  return (
    <div className="channel-list">
      {PLATFORM_LIST.map((platform) => {
        const account = authenticatedAccounts.find((item) => item.platform === platform.id);
        const connected = Boolean(account?.isAuthenticated);
        const selected = selectedPlatforms.includes(platform.id);

        return (
          <div className={`channel-row ${selected ? 'channel-selected' : ''}`} key={platform.id}>
            <span className="channel-icon" style={{ '--platform-color': platform.color } as CSSProperties}>
              {platform.icon}
            </span>
            <div className="channel-info">
              <strong>{platform.name}</strong>
              <span className={connected ? 'channel-connected' : 'channel-disconnected'}>
                {connected ? account?.username || 'Connected' : 'Not connected'}
              </span>
            </div>
            {connected ? (
              <div className="channel-actions">
                <button
                  className="channel-preview-button"
                  type="button"
                  onClick={() => onPreview(platform.id)}
                  aria-label={`Preview ${platform.name} post`}
                >
                  Preview
                </button>
                <label className="channel-toggle" aria-label={`Publish to ${platform.name}`}>
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onPlatformToggle(platform.id)}
                  />
                  <span className="toggle-track" />
                </label>
              </div>
            ) : (
              <button className="connect-button" type="button" onClick={() => onAuthenticate(platform.id)}>
                Connect
              </button>
            )}
            <span className="visually-hidden">{PLATFORMS[platform.id].name}</span>
          </div>
        );
      })}
      {authenticatedAccounts.length === 0 && (
        <p className="channels-empty">Connect a social account to choose a publishing destination.</p>
      )}
    </div>
  );
}
