import { Hono } from 'hono';
import { postToday } from '../daily';

export const scheduler = new Hono();

// Every day just after midnight US Eastern (04:01 and 05:01 UTC cover summer and winter time; it posts once): a fresh post for the new Tandem Daily challenge.
scheduler.post('/daily-post', async (c) => {
  try {
    const post = await postToday();
    return c.json({ status: 'success', message: post ? `Posted ${post.id}` : 'Already posted today' });
  } catch (error) {
    console.error(`Daily post failed: ${error}`);
    return c.json({ status: 'error', message: 'Daily post failed' }, 500);
  }
});
