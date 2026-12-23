import { createFileRoute } from '@tanstack/react-router'

import { INVOICES_HTML } from '@/lib/invoices-page'

export const Route = createFileRoute('/invoices')({
  server: {
    handlers: {
      GET: async () =>
        new Response(INVOICES_HTML, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex',
          },
        }),
    },
  },
})
