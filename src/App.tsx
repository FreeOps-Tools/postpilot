import { useEffect, useMemo, useState } from 'react';
import { AuthenticatedAccount, PostContent, SocialPlatform } from './types';
import ContentEditor from './components/ContentEditor';
import PlatformPreview from './components/PlatformPreview';
import PlatformSelector from './components/PlatformSelector';
import ValidationResults from './components/ValidationResults';
import { PLATFORMS } from './constants/platforms';
import { api } from './services/api';
import { validateContentForPlatform } from './utils/contentValidator';
import './App.css';

type PostResult = {
  success: boolean;
  platform: string;
  error?: string;
  postId?: string;
  url?: string;
};

const emptyContent = (): PostContent => ({ text: '', images: [], videos: [] });

function App() {
  const [authenticatedAccounts, setAuthenticatedAccounts] = useState<AuthenticatedAccount[]>([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([]);
  const [previewPlatform, setPreviewPlatform] = useState<SocialPlatform | null>(null);
  const [content, setContent] = useState<PostContent>(emptyContent);
  const [textVariants, setTextVariants] = useState<Partial<Record<SocialPlatform, string>>>({});
  const [activePlatform, setActivePlatform] = useState<SocialPlatform | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const [postResults, setPostResults] = useState<PostResult[]>([]);
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    void loadAccounts();

    const params = new URLSearchParams(window.location.search);
    const authStatus = params.get('auth');
    const platform = params.get('platform');
    const error = params.get('error');

    if (authStatus === 'success' && platform) {
      setNotice(`Connected to ${PLATFORMS[platform]?.name ?? platform}.`);
      void loadAccounts();
    } else if (error) {
      setNotice(`Connection failed: ${error.split('_').join(' ')}.`);
    }

    if (authStatus || error) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const validations = useMemo(
    () =>
      selectedPlatforms.map((platform) =>
        validateContentForPlatform(
          { ...content, text: textVariants[platform] ?? content.text },
          platform
        )
      ),
    [content, selectedPlatforms, textVariants]
  );

  const activeText = activePlatform
    ? textVariants[activePlatform] ?? content.text
    : content.text;
  const activePlatformConfig = activePlatform ? PLATFORMS[activePlatform] : null;
  const previewText = previewPlatform
    ? textVariants[previewPlatform] ?? content.text
    : '';
  const previewValidation = previewPlatform
    ? validateContentForPlatform({ ...content, text: previewText }, previewPlatform)
    : null;

  async function loadAccounts() {
    try {
      setAuthenticatedAccounts(await api.getAccounts());
      setLoadError('');
    } catch {
      setLoadError('Could not load connected accounts. Check that the API server is running.');
    }
  }

  function handlePlatformToggle(platform: SocialPlatform) {
    const next = selectedPlatforms.includes(platform)
      ? selectedPlatforms.filter((item) => item !== platform)
      : [...selectedPlatforms, platform];
    setSelectedPlatforms(next);
    if (activePlatform && !next.includes(activePlatform)) {
      setActivePlatform(next[0] ?? null);
    }
    setPostResults([]);
  }

  function handleTextChange(text: string) {
    setPostResults([]);
    if (!activePlatform) {
      setContent((current) => ({ ...current, text }));
      return;
    }
    setTextVariants((current) => ({ ...current, [activePlatform]: text }));
  }

  function handleContentChange(nextContent: PostContent) {
    setContent(nextContent);
    setPostResults([]);
  }

  function handleUseSharedCopy() {
    if (!activePlatform) return;
    setPostResults([]);
    setTextVariants((current) => {
      const next = { ...current };
      delete next[activePlatform];
      return next;
    });
  }

  function handleCustomizePreview() {
    if (!previewPlatform) return;
    if (!selectedPlatforms.includes(previewPlatform)) {
      setSelectedPlatforms((current) =>
        current.includes(previewPlatform) ? current : [...current, previewPlatform]
      );
    }
    setActivePlatform(previewPlatform);
    setPreviewPlatform(null);
  }

  async function handlePost() {
    if (!selectedPlatforms.length || validations.some((result) => !result.isValid)) return;

    setIsPosting(true);
    setPostResults([]);
    setNotice('');
    try {
      const results = await api.postToPlatforms(selectedPlatforms, content, textVariants);
      setPostResults(results);
      const succeeded = results.filter((result) => result.success).length;
      setNotice(
        succeeded === results.length
          ? `Published to ${succeeded} ${succeeded === 1 ? 'channel' : 'channels'}.`
          : `Published to ${succeeded} of ${results.length} channels. Review the results below.`
      );
      if (succeeded === results.length) {
        setContent(emptyContent());
        setTextVariants({});
        setSelectedPlatforms([]);
        setActivePlatform(null);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Publishing failed. Please try again.');
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <a className="brand" href="/" aria-label="PostPilot home">
          <span className="brand-mark" aria-hidden="true">P</span>
          <span>postpilot</span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Workspace">
          <a className="nav-item active" href="#composer">
            <span aria-hidden="true">✎</span> Create post
          </a>
          <a className="nav-item" href="#channels">
            <span aria-hidden="true">◎</span> Channels
          </a>
        </nav>
        <div className="sidebar-note">
          <span className="note-icon" aria-hidden="true">✦</span>
          <strong>One idea, every channel</strong>
          <p>Fine-tune each version before anything is published.</p>
        </div>
        <div className="sidebar-footer">
          <span className="avatar">PP</span>
          <span><strong>My workspace</strong><small>Personal account</small></span>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <span className="breadcrumb">Workspace <span>/</span> Composer</span>
          <div className="topbar-actions">
            <span className="draft-indicator"><span /> Not saved</span>
            <button className="avatar avatar-button" type="button" aria-label="Account menu">PP</button>
          </div>
        </header>

        <div className="page-content" id="composer">
          <div className="page-heading">
            <div>
              <div className="eyebrow">PUBLISHING STUDIO</div>
              <h1>Create a post</h1>
              <p>Start with one idea, then tailor it to every channel.</p>
            </div>
            <div className="step-pill"><span>1</span> Compose <i /> <span>2</span> Review</div>
          </div>

          {notice && <div className="notice" role="status">{notice}</div>}
          {loadError && <div className="notice notice-error" role="alert">{loadError}</div>}

          <div className="composer-grid">
            <section className="panel editor-panel" aria-labelledby="editor-title">
              <div className="panel-heading">
                <div>
                  <div className="section-kicker">STEP 1</div>
                  <h2 id="editor-title">Compose your content</h2>
                </div>
                <span className="save-status"><span /> New draft</span>
              </div>

              <div className="variant-tabs" role="tablist" aria-label="Post copy">
                <button
                  className={`variant-tab ${activePlatform === null ? 'selected' : ''}`}
                  type="button"
                  role="tab"
                  aria-selected={activePlatform === null}
                  onClick={() => setActivePlatform(null)}
                >
                  Shared copy
                </button>
                {selectedPlatforms.map((platform) => (
                  <button
                    className={`variant-tab ${activePlatform === platform ? 'selected' : ''}`}
                    key={platform}
                    type="button"
                    role="tab"
                    aria-selected={activePlatform === platform}
                    onClick={() => setActivePlatform(platform)}
                  >
                    <span>{PLATFORMS[platform].icon}</span>
                    {PLATFORMS[platform].name}
                    {textVariants[platform] !== undefined && <i className="custom-dot" title="Customized copy" />}
                  </button>
                ))}
              </div>

              <div className="variant-caption">
                <span>{activePlatformConfig ? `${activePlatformConfig.name} version` : 'Your starting point'}</span>
                {activePlatform && textVariants[activePlatform] !== undefined && (
                  <button className="text-button" type="button" onClick={handleUseSharedCopy}>Use shared copy</button>
                )}
              </div>

              <ContentEditor
                content={content}
                text={activeText}
                onTextChange={handleTextChange}
                onChange={handleContentChange}
                selectedPlatforms={selectedPlatforms}
                activePlatform={activePlatform}
              />

              <div className="editor-footer">
                <span><span aria-hidden="true">⌁</span> Your copy is never changed automatically.</span>
                <span>{content.images.length + content.videos.length} media attached</span>
              </div>
            </section>

            <aside className="side-column">
              <section className="panel channels-panel" id="channels" aria-labelledby="channels-title">
                <div className="panel-heading compact-heading">
                  <div>
                    <div className="section-kicker">STEP 2</div>
                    <h2 id="channels-title">Choose channels</h2>
                  </div>
                  <span className="count-pill">{selectedPlatforms.length} selected</span>
                </div>
                <p className="panel-description">Select connected accounts to prepare a post for each.</p>
                <PlatformSelector
                  selectedPlatforms={selectedPlatforms}
                  authenticatedAccounts={authenticatedAccounts}
                  onPlatformToggle={handlePlatformToggle}
                  onAuthenticate={(platform) => api.authenticate(platform)}
                  onPreview={setPreviewPlatform}
                />
              </section>

              <section className="panel review-panel" aria-labelledby="review-title">
                <div className="panel-heading compact-heading">
                  <div>
                    <div className="section-kicker">STEP 3</div>
                    <h2 id="review-title">Ready to publish?</h2>
                  </div>
                </div>
                {selectedPlatforms.length === 0 ? (
                  <div className="empty-review">
                    <span aria-hidden="true">↗</span>
                    <p>Select at least one connected channel to see your checks.</p>
                  </div>
                ) : (
                  <ValidationResults validations={validations} />
                )}
                <button
                  className="publish-button"
                  type="button"
                  onClick={handlePost}
                  disabled={
                    isPosting ||
                    selectedPlatforms.length === 0 ||
                    validations.some((result) => !result.isValid) ||
                    content.images.length > 0 ||
                    content.videos.length > 0 ||
                    !content.text.trim() && !Object.values(textVariants).some((text) => text?.trim())
                  }
                >
                  {isPosting ? 'Publishing…' : `Publish to ${selectedPlatforms.length || 'channels'}`}
                  {!isPosting && <span aria-hidden="true">↗</span>}
                </button>
                <p className="publish-footnote">
                  {content.images.length + content.videos.length > 0
                    ? 'Media publishing is not available yet. Remove attachments to publish text only.'
                    : 'Each channel is checked before publishing.'}
                </p>
              </section>
            </aside>
          </div>

          {postResults.length > 0 && (
            <section className="panel results-panel" aria-labelledby="results-title">
              <h2 id="results-title">Publishing results</h2>
              <div className="results-grid">
                {postResults.map((result) => (
                  <div className={`result-row ${result.success ? 'result-success' : 'result-failed'}`} key={result.platform}>
                    <span>{PLATFORMS[result.platform]?.icon ?? '•'}</span>
                    <strong>{PLATFORMS[result.platform]?.name ?? result.platform}</strong>
                    <span>{result.success ? 'Published' : result.error}</span>
                    {result.url && <a href={result.url} target="_blank" rel="noopener noreferrer">View post ↗</a>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <footer className="page-footer">
            <span>PostPilot <span aria-hidden="true">·</span> Thoughtful publishing, everywhere.</span>
            <span>Connected channels: {authenticatedAccounts.length}</span>
          </footer>
        </div>
      </main>
      {previewPlatform && previewValidation && (
        <PlatformPreview
          platform={previewPlatform}
          account={authenticatedAccounts.find((account) => account.platform === previewPlatform)}
          content={content}
          text={previewText}
          isCustomized={textVariants[previewPlatform] !== undefined}
          isSelected={selectedPlatforms.includes(previewPlatform)}
          validation={previewValidation}
          onClose={() => setPreviewPlatform(null)}
          onCustomize={handleCustomizePreview}
        />
      )}
    </div>
  );
}

export default App;
