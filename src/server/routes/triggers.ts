import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { createPost } from '../post';

export const triggers = new Hono();

// The first Tandem post appears as soon as the app is installed.
triggers.post('/on-app-install', async (c) => {
  try {
    await createPost();
    return c.json<TriggerResponse>({ status: 'success', message: 'Tandem post created' });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>({ status: 'error', message: 'Failed to create post' }, 400);
  }
});
