import express from 'express';
import cors from 'cors';
import { config } from './config';
import authRoutes from './routes/auth.js';
import postRoutes from './routes/posts.js';

const app = express();
const frontendOrigin = new URL(config.frontendUrl).origin;

// Middleware
app.disable('x-powered-by');
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
    req.get('origin') !== frontendOrigin
  ) {
    return res.status(403).json({ error: 'Request origin is not allowed.' });
  }
  return next();
});
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: true, limit: '32kb' }));

// Routes
app.use('/auth', authRoutes);
app.use('/api', postRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Start server
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`🚀 PostPilot server running on http://localhost:${PORT}`);
  console.log(`📱 Frontend URL: ${config.frontendUrl}`);
});


