import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { api } from './api';
import { rooms, Conflict } from './rooms';
import { ai } from './ai';
import { daily } from './daily';
import { menu } from './routes/menu';
import { triggers } from './routes/triggers';
import { scheduler } from './routes/scheduler';
import { HttpError } from './data';

const app = new Hono();

app.route('/api/rooms', rooms);
app.route('/api/ai', ai);
app.route('/api/daily', daily);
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

serve({ fetch: app.fetch, createServer, port: getServerPort() });
