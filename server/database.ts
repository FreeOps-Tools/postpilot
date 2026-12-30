import Database from 'better-sqlite3';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(__dirname, '../data/postpilot.db'));

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL,
    user_id TEXT NOT NULL,
    username TEXT,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    token_expires_at INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(platform, user_id)
  );

  CREATE INDEX IF NOT EXISTS idx_platform_user ON accounts(platform, user_id);
`);

const encryptedPrefix = 'enc:v1:';

function getEncryptionKey(): Buffer {
  if (!/^[a-fA-F0-9]{64}$/.test(config.tokenEncryptionKey)) {
    throw new Error('Set TOKEN_ENCRYPTION_KEY to a 32-byte hexadecimal key before connecting social accounts.');
  }
  return Buffer.from(config.tokenEncryptionKey, 'hex');
}

function encryptToken(token: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return `${encryptedPrefix}${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${ciphertext.toString('base64')}`;
}

function decryptToken(token: string, key: Buffer): string {
  if (!token.startsWith(encryptedPrefix)) {
    throw new Error('Stored OAuth token has an unsupported encryption format.');
  }

  const parts = token.slice(encryptedPrefix.length).split(':');
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new Error('Stored OAuth token is malformed.');
  }
  const [iv, authTag, ciphertext] = parts.map((part) => Buffer.from(part, 'base64'));
  if (!iv || iv.length !== 12 || !authTag || authTag.length !== 16 || !ciphertext) {
    throw new Error('Stored OAuth token is malformed.');
  }
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

function encryptOrVerifyToken(token: string, key: Buffer): string {
  if (!token.startsWith(encryptedPrefix)) {
    return encryptToken(token, key);
  }
  decryptToken(token, key);
  return token;
}

function migrateTokensToEncryptedStorage() {
  const rows = db.prepare('SELECT id, access_token, refresh_token FROM accounts').all() as Array<{
    id: number;
    access_token: string;
    refresh_token: string | null;
  }>;
  if (!rows.length) return;

  const key = getEncryptionKey();
  const update = db.prepare('UPDATE accounts SET access_token = ?, refresh_token = ? WHERE id = ?');
  db.transaction(() => {
    for (const row of rows) {
      const accessToken = encryptOrVerifyToken(row.access_token, key);
      const refreshToken = row.refresh_token ? encryptOrVerifyToken(row.refresh_token, key) : null;
      update.run(accessToken, refreshToken, row.id);
    }
  })();
}

migrateTokensToEncryptedStorage();

export interface Account {
  id: number;
  platform: string;
  user_id: string;
  username: string | null;
  access_token: string;
  refresh_token: string | null;
  token_expires_at: number | null;
  created_at: string;
  updated_at: string;
}

export const accountsDb = {
  save: (account: Omit<Account, 'id' | 'created_at' | 'updated_at'>) => {
    const key = getEncryptionKey();
    const stmt = db.prepare(`
      INSERT INTO accounts (platform, user_id, username, access_token, refresh_token, token_expires_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(platform, user_id) DO UPDATE SET
        username = excluded.username,
        access_token = excluded.access_token,
        refresh_token = excluded.refresh_token,
        token_expires_at = excluded.token_expires_at,
        updated_at = CURRENT_TIMESTAMP
    `);
    return stmt.run(
      account.platform,
      account.user_id,
      account.username,
      encryptToken(account.access_token, key),
      account.refresh_token ? encryptToken(account.refresh_token, key) : null,
      account.token_expires_at
    );
  },

  findByPlatform: (platform: string): Account[] => {
    const stmt = db.prepare('SELECT * FROM accounts WHERE platform = ?');
    return (stmt.all(platform) as Account[]).map((account) => decryptAccount(account));
  },

  findByPlatformAndUserId: (platform: string, user_id: string): Account | null => {
    const stmt = db.prepare('SELECT * FROM accounts WHERE platform = ? AND user_id = ?');
    const account = stmt.get(platform, user_id) as Account | undefined;
    return account ? decryptAccount(account) : null;
  },

  delete: (platform: string, user_id: string) => {
    const stmt = db.prepare('DELETE FROM accounts WHERE platform = ? AND user_id = ?');
    return stmt.run(platform, user_id);
  },

  getAll: (): Account[] => {
    const stmt = db.prepare('SELECT * FROM accounts ORDER BY platform, username');
    return (stmt.all() as Account[]).map((account) => decryptAccount(account));
  },
};

function decryptAccount(account: Account): Account {
  const key = getEncryptionKey();
  return {
    ...account,
    access_token: decryptToken(account.access_token, key),
    refresh_token: account.refresh_token ? decryptToken(account.refresh_token, key) : null,
  };
}

export default db;


