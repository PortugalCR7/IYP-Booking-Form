// Vercel serverless entry: serves /api/* with the same Express app as server.ts.
// The static SPA (dist/) is served by Vercel directly.
import { createApp } from '../server.ts';

export default createApp();
