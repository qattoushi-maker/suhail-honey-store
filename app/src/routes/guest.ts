import { createFileRoute } from '@tanstack/react-router'

import { GUEST_HTML } from '@/lib/guest-page'

export const Route = createFileRoute('/guest')({
  server: {
    handlers: {
      GET: async () =>
        new Response(GUEST_HTML, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex',
          },
        }),
    },
  },
})
