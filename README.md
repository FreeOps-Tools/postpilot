# PostPilot - Open Source Social Media Posting App 🚀

PostPilot is an open-source workspace for composing and tailoring posts for multiple social channels. Start with one idea, customize each channel's copy, review platform checks, and publish text-only posts where an adapter is configured.

## ✨ Features

- **Channel-specific copy**: Keep a shared starting point and customize the text for each selected channel
- **Connected channel previews**: Review the account, copy, and checks before publishing
- **Live validation**: Review platform length and media constraints before publishing
- **X character counting**: Uses X's weighted character rules, including URL and Unicode handling
- **OAuth state protection**: Provider callbacks validate a short-lived state cookie; X uses PKCE
- **Responsive composer**: Preview attachments and review publishing readiness in one workspace

## Current implementation status

- Text publishing adapters are still prototypes and require verification against each provider's current API, app review, permissions, and account type before production use.
- Image and video attachments are preview-only. Publishing is disabled when media is attached so files are not silently omitted.
- Automatic X threading, scheduling, persistent drafts, and AI rewriting are not implemented. Over-limit copy is blocked rather than truncated or rewritten.
- Instagram and TikTok require additional platform-specific publishing workflows; connecting an account does not mean every publishing format is available.

Do not expose this prototype publicly or use it for production publishing. It does not yet provide application user accounts or tenant isolation, and every platform adapter still needs provider-specific implementation and review. OAuth tokens are encrypted at rest with `TOKEN_ENCRYPTION_KEY`.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- OAuth credentials for the platforms you want to use

### Installation

1. Clone the repository:
```bash
git clone git@github.com:FreeOps-Tools/postpilot.git
cd postpilot
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Generate a 32-byte key with `openssl rand -hex 32`, add it as `TOKEN_ENCRYPTION_KEY` in `.env`, then add OAuth credentials for the platforms you want to connect. Keep the key private and back it up securely; losing it makes saved social tokens unreadable.

### Getting OAuth Credentials

#### LinkedIn
1. Go to [LinkedIn Developers](https://www.linkedin.com/developers/)
2. Create a new app
3. Add redirect URI: `http://localhost:3001/auth/linkedin/callback`
4. Request permissions: `r_liteprofile`, `r_emailaddress`, `w_member_social`

#### Twitter/X
1. Go to [Twitter Developer Portal](https://developer.twitter.com/)
2. Create a new app
3. Set callback URL: `http://localhost:3001/auth/twitter/callback`
4. Enable OAuth 2.0

#### Facebook
1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app
3. Add Facebook Login product
4. Set redirect URI: `http://localhost:3001/auth/facebook/callback`
5. Request permissions: `pages_manage_posts`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`

#### Instagram
- Uses Facebook OAuth (same app)
- Requires Instagram Business Account
- Set redirect URI: `http://localhost:3001/auth/instagram/callback`

#### TikTok
1. Go to [TikTok Developers](https://developers.tiktok.com/)
2. Create a new app
3. Set redirect URI: `http://localhost:3001/auth/tiktok/callback`
4. Request permissions: `user.info.basic`, `video.upload`

### Running the Application

Start both frontend and backend:
```bash
npm run dev
```

Or run them separately:
```bash
# Backend only
npm run dev:server

# Frontend only
npm run dev:client
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

### Building for Production

```bash
npm run build
npm run build:server
npm start
```

## 📁 Project Structure

```
postpilot/
├── server/              # Backend server
│   ├── routes/          # API routes
│   ├── services/        # Platform posting services
│   ├── database.ts      # Database setup
│   └── index.ts         # Server entry point
├── src/                 # Frontend React app
│   ├── components/      # React components
│   ├── services/        # API client
│   ├── utils/           # Utilities
│   └── types/           # TypeScript types
└── data/                # SQLite database (created automatically)
```

## 🔧 How It Works

1. **Authenticate**: Connect your social media accounts via OAuth
2. **Create Content**: Write your post and upload media
3. **Select Platforms**: Choose which platforms to post to
4. **Validate**: System validates content against platform rules
5. **Review and publish**: Resolve validation errors, then publish text-only content to selected channels

## 🎯 Platform-Specific Rules

### LinkedIn
- The composer currently enforces a 3,000-character text limit.
- Organic multi-image posts use a separate platform format; media publishing is not yet enabled.

### Twitter/X
- The standard post limit is 280 weighted characters. URLs and some Unicode characters have special weights.
- Over-limit text is blocked; threading is not yet implemented.
- Media publishing is not yet enabled.

### Facebook
- Publishing requires a Page destination and the appropriate Page access token and permissions.
- Media publishing is not yet enabled.

### Instagram
- Publishing requires an eligible professional account and a media-container workflow.
- Media publishing is not yet enabled.

### TikTok
- Direct publishing depends on approved API scopes and app review.
- Video publishing is not yet enabled.

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Submit a Pull Request

## 📄 License

This project is licensed under the [MIT License](LICENSE).

## 🙏 Acknowledgments

We appreciate your contribution to PostPilot. Together, we can make this project even better!

If you have any questions or need assistance, don't hesitate to reach out to [rufilboy@gmail.com](mailto:rufilboy@gmail.com).

Happy coding! 🚀
