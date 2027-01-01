import { AuthenticatedAccount, PostContent, SocialPlatform } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface AccountResponse {
  platform: SocialPlatform;
  username?: string;
  isAuthenticated: boolean;
}

export const api = {
  async getAccounts(): Promise<AuthenticatedAccount[]> {
    const response = await fetch(`${API_BASE}/auth/accounts`);
    if (!response.ok) {
      throw new Error('Could not load connected accounts.');
    }
    const accounts = await response.json() as AccountResponse[];
    return accounts.map((account) => ({
      platform: account.platform,
      username: account.username || 'User',
      isAuthenticated: account.isAuthenticated,
    }));
  },

  async authenticate(platform: SocialPlatform): Promise<void> {
    window.location.href = `${API_BASE}/auth/${platform}`;
  },

  async disconnectAccount(platform: SocialPlatform, userId: string): Promise<void> {
    await fetch(`${API_BASE}/auth/accounts/${platform}/${userId}`, {
      method: 'DELETE',
    });
  },

  async postToPlatforms(
    platforms: SocialPlatform[],
    content: PostContent,
    textVariants: Partial<Record<SocialPlatform, string>>
  ): Promise<Array<{ success: boolean; platform: string; error?: string; postId?: string; url?: string }>> {
    const formData = new FormData();
    formData.append('text', content.text);
    formData.append('platforms', JSON.stringify(platforms));
    formData.append('textVariants', JSON.stringify(textVariants));

    content.images.forEach((image) => {
      formData.append('images', image);
    });

    content.videos.forEach((video) => {
      formData.append('videos', video);
    });

    const response = await fetch(`${API_BASE}/api/post`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error || 'Failed to publish.');
    }

    const data = await response.json();
    return data.results;
  },
};


