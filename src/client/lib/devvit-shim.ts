// Local browser replacement for @devvit/web/client using SSE for realtime rooms.
import { toast } from 'sonner';

export const context: {
  userId?: string;
  username?: string;
  subredditName?: string;
  postId?: string;
} = {
  subredditName: 'tandem_local',
};

export function showLoginPrompt(): void {
  toast('Sign-in is only available inside Reddit. You can still play as a guest!');
}

export async function showShareSheet(opts: { data?: string; title?: string; text?: string }): Promise<void> {
  const url = typeof window !== 'undefined' && opts.data
    ? `${window.location.origin}/?room=${encodeURIComponent(opts.data)}`
    : typeof window !== 'undefined'
      ? window.location.href
      : '';
  if (typeof navigator !== 'undefined' && navigator.share) {
    const shareData: ShareData = { url };
    if (opts.title !== undefined) shareData.title = opts.title;
    if (opts.text !== undefined) shareData.text = opts.text;
    await navigator.share(shareData);
    return;
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard && url) {
    await navigator.clipboard.writeText(url);
    toast.success(`Invite link copied! Room code: ${opts.data ?? ''}`);
    return;
  }
  throw new Error('Share sheet unavailable');
}

export function getShareData(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('room') ?? null;
}

export function requestExpandedMode(_event?: Event, _entrypoint?: string): void {
  if (typeof window !== 'undefined') {
    window.location.href = '/';
  }
}

const sources = new Map<string, EventSource>();

export function connectRealtime({
  channel,
  onMessage,
}: {
  channel: string;
  onMessage: (data: unknown) => void;
}): void {
  disconnectRealtime(channel);
  if (typeof EventSource === 'undefined') return;
  const es = new EventSource(`/api/realtime/${encodeURIComponent(channel)}`);
  es.onmessage = (event) => {
    try {
      const parsed = JSON.parse(event.data);
      onMessage(parsed);
    } catch {
      // Ignore malformed payloads
    }
  };
  sources.set(channel, es);
}

export function disconnectRealtime(channel: string): void {
  const es = sources.get(channel);
  if (es) {
    es.close();
    sources.delete(channel);
  }
}
