// The full game (Reddit's expanded view). Routes live in ./routes; the URL is kept in memory, because Reddit owns the page address.
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/800.css';
import './styles.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient } from '@tanstack/react-query';
import { RouterProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { getShareData } from '@devvit/web/client';
import { routeTree } from './routeTree.gen';

// A shared invite link opens straight into that room.
const invite = getShareData();
const start = invite && /^[A-Z0-9]{3,8}$/.test(invite) ? `/room/${invite}` : '/';

const queryClient = new QueryClient();
const router = createRouter({
  routeTree,
  history: createMemoryHistory({ initialEntries: [start] }),
  context: { queryClient },
  defaultPreloadStaleTime: 0,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  );
}
