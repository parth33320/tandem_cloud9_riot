import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, redis } from '@devvit/web/server';
import { createPost } from '../post';

export const menu = new Hono();

// Moderators: add a new Tandem post to the subreddit.
menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();
    return c.json<UiResponse>({ navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}` });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});

// Moderators: reset community words, votes, scores and trap lists (built-in words stay). Replaces the old admin page.
menu.post('/reset', async (c) => {
  const keys = ['cw', 'cw:form', 'cw:net', 'cw:next', 'misses', 'lb:zh2ja', 'lb:ja2zh', 'lb:en', 'streaks', 'streaks:best', 'daily:bonusUsed'];
  const players = Object.keys(await redis.hGetAll('players'));
  for (const id of players) keys.push(`votes:${id}`, `missed:${id}`, `scores:${id}`);
  await redis.del(...keys);
  return c.json<UiResponse>({ showToast: `Tandem was reset (${players.length} players' progress cleared).` });
});
