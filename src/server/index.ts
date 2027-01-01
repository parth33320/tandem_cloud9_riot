import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { Hono } from 'hono';
import { getRequestListener } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { getServerPort, runWithUser, subscribeChannel } from './devvit-shim';
import { api } from './api';
import { rooms, Conflict } from './rooms';
import { glyphs } from './glyphs';
import { ai } from './ai';
import { daily } from './daily';
import { menu } from './routes/menu';
import { triggers } from './routes/triggers';
import { scheduler } from './routes/scheduler';
import { HttpError } from './data';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  appendSetCookie,
  consumeOAuthState,
  createOAuthState,
  deleteOAuthSession,
  getCookieValue,
  getOAuthSession,
  getRedirectUri,
  isAllowedRequestOrigin,
  isGithubOAuthConfigured,
  renderOAuthCallbackHtml,
  saveOAuthSession,
  serializeOAuthCookie,
} from './oauth';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

const app = new Hono();

// Resolve authenticated GitHub session cookie per request without mutating shared globals.
app.use('/api/*', async (c, next) => {
  const session = getOAuthSession(getCookieValue(c, SESSION_COOKIE_NAME));
  const reqUser = session
    ? {
        userId: session.user.id,
        username: session.user.username,
        ...(session.user.avatar_url ? { snoovatar: session.user.avatar_url } : {}),
      }
    : undefined;
  return runWithUser(reqUser, () => next());
});

// ---- GitHub OAuth 2.0 (popup flow) ------------------------------------------
app.get('/api/auth/url', (c) => {
  const clientId = process.env['GITHUB_CLIENT_ID'];
  if (!clientId) {
    return c.json({ error: 'GITHUB_CLIENT_ID is not configured in Settings > Secrets.' }, 500);
  }
  const { state, nonce } = createOAuthState();
  appendSetCookie(c, serializeOAuthCookie(STATE_COOKIE_NAME, nonce, '/auth/callback', 600));
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: 'read:user',
    state,
  });
  return c.json({ url: `${GITHUB_AUTHORIZE_URL}?${params.toString()}` });
});

const handleGithubCallback = async (c: import('hono').Context) => {
  const error = c.req.query('error');
  const code = c.req.query('code');
  const state = c.req.query('state');
  const stateNonce = getCookieValue(c, STATE_COOKIE_NAME);

  appendSetCookie(c, serializeOAuthCookie(STATE_COOKIE_NAME, '', '/auth/callback', 0));

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    return c.html(renderOAuthCallbackHtml(false, error || 'Invalid OAuth state'), 400);
  }

  const clientId = process.env['GITHUB_CLIENT_ID'];
  const clientSecret = process.env['GITHUB_CLIENT_SECRET'];
  if (!clientId || !clientSecret) {
    return c.html(renderOAuthCallbackHtml(false, 'GitHub OAuth credentials are not configured.'), 500);
  }

  try {
    const tokenResp = await fetch(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const tokenData = (await tokenResp.json().catch(() => ({}))) as { access_token?: string; error?: string };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error || 'Token exchange failed');
    }

    const userResp = await fetch(GITHUB_USER_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${tokenData.access_token}`,
        'User-Agent': 'Tandem-App',
      },
    });
    const ghUser = (await userResp.json().catch(() => ({}))) as {
      id?: number;
      login?: string;
      avatar_url?: string | null;
    };
    if (!userResp.ok || !ghUser.id || !ghUser.login) {
      throw new Error('Could not read GitHub profile');
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveOAuthSession(sessionId, tokenData.access_token, {
      id: `gh:${ghUser.id}`,
      username: ghUser.login,
      avatar_url: ghUser.avatar_url ?? null,
    });
    appendSetCookie(c, serializeOAuthCookie(SESSION_COOKIE_NAME, sessionId, '/', 7 * 24 * 60 * 60));
    return c.html(renderOAuthCallbackHtml(true), 200);
  } catch (err) {
    console.error('GitHub OAuth callback error:', err);
    // Avoid 502/503/504: AI Studio's Nginx proxy intercepts them with warmup.html.
    return c.html(renderOAuthCallbackHtml(false, 'Token exchange failed'), 500);
  }
};

app.get('/auth/callback', handleGithubCallback);
app.get('/auth/callback/', handleGithubCallback);

app.get('/api/auth/status', (c) => {
  const session = getOAuthSession(getCookieValue(c, SESSION_COOKIE_NAME));
  return c.json({
    connected: Boolean(session),
    user: session?.user ?? null,
    githubConfigured: isGithubOAuthConfigured(),
  });
});

app.post('/api/auth/logout', (c) => {
  if (!isAllowedRequestOrigin(c.req.header('origin'))) {
    return c.json({ error: 'Forbidden origin' }, 403);
  }
  const sid = getCookieValue(c, SESSION_COOKIE_NAME);
  deleteOAuthSession(sid);
  appendSetCookie(c, serializeOAuthCookie(SESSION_COOKIE_NAME, '', '/', 0));
  return c.json({ ok: true });
});

// Server-Sent Events stream replacing Devvit Realtime channels.
app.get('/api/realtime/:channel', (c) => {
  const channel = c.req.param('channel');
  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const safeSend = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup?.();
        }
      };

      const unsubscribe = subscribeChannel(channel, (payload) => {
        safeSend(`data: ${payload}\n\n`);
      });

      const keepAlive = setInterval(() => {
        safeSend(': ping\n\n');
      }, 25000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      safeSend(': connected\n\n');
      c.req.raw.signal.addEventListener('abort', () => cleanup?.());
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
});

app.route('/api/rooms', rooms);
app.route('/api/ai', ai);
app.route('/api/daily', daily);
app.route('/api/glyphs', glyphs);
app.route('/api', api);

const internal = new Hono();
internal.route('/menu', menu);
internal.route('/triggers', triggers);
internal.route('/scheduler', scheduler);
app.route('/internal', internal);

// JSON errors for every route: a clear message, never a stack trace.
app.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message, ...err.extra }, err.status as 400);
  if (err instanceof Conflict) return c.json({ error: err.message }, 409);
  console.error(err);
  return c.json({ error: 'Something went wrong on the server. Please try again.' }, 500);
});

const port = getServerPort();
const isProd = process.env.NODE_ENV === 'production';

async function start() {
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist/client');
    const indexPath = path.join(distDir, 'index.html');
    app.use('/*', serveStatic({ root: './dist/client' }));
    app.get('*', (c) => {
      if (fs.existsSync(indexPath)) {
        return c.html(fs.readFileSync(indexPath, 'utf-8'));
      }
      return c.text('Build not found. Run npm run build first.', 404);
    });
    const listener = getRequestListener(app.fetch);
    createServer(listener).listen(port, '0.0.0.0', () => {
      console.log(`Tandem server listening on http://0.0.0.0:${port} (production)`);
    });
    return;
  }

  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: false, allowedHosts: true },
    appType: 'spa',
  });
  const apiListener = getRequestListener(app.fetch);

  createServer((req, res) => {
    const url = req.url ?? '/';
    if (
      url.startsWith('/api/') ||
      url === '/api' ||
      url.startsWith('/internal/') ||
      url === '/internal' ||
      url.startsWith('/auth/callback')
    ) {
      void apiListener(req, res);
      return;
    }
    vite.middlewares(req, res);
  }).listen(port, '0.0.0.0', () => {
    console.log(`Tandem dev server listening on http://0.0.0.0:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start Tandem server:', err);
  process.exit(1);
});
