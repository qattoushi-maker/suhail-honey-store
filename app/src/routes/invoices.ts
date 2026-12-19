import { createFileRoute } from '@tanstack/react-router'

const INVOICES_URL =
  'https://script.google.com/a/macros/suhailhoneys.com/s/AKfycbxqHjneaUJgsYmHtp34sTHyodxSy1g8Its_5JlM7xEC8kJljk-Ylrb5ODLSCnFMjHHOag/exec'

export const Route = createFileRoute('/invoices')({
  server: {
    handlers: {
      GET: async () =>
        new Response(null, {
          status: 302,
          headers: { Location: INVOICES_URL, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
        }),
    },
  },
})
