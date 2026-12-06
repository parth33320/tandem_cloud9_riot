import { postToday } from './daily';

/** A new post for today's Tandem Daily (a moderator can always add one, even if today's already exists). */
export const createPost = async () => {
  const post = await postToday(true);
  if (!post) throw new Error('No post was created.');
  return post;
};
