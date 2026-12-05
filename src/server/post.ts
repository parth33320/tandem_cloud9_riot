import { reddit } from '@devvit/web/server';

export const createPost = async () =>
  reddit.submitCustomPost({ title: 'Tandem: Chinese × Japanese false friends. Can you spot the trap?' });
