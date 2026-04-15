export const config = {
  app: {
    name: 'My App Name',
    slug: 'my-app',
    schema: 'myapp',
    description: 'This is a sample app description',
    version: '1.0.0',
    url: 'https://example.com',
    supportEmail: 'support@example.com',
  },

  supabase: {
    url: 'https://your-project-id.supabase.co',
    anonKey: 'your-anon-key-here',
  },

  server: {
    url: 'https://example.com/api',
  },

  walletConnect: {
    projectId: 'your-walletconnect-project-id',
    wirefluidChainId: 12345,
  },

  ticketContract: {
    address: '0x1234567890abcdef1234567890abcdef12345678',
  },

  sportmonks: {
    apiToken: 'your-sportmonks-api-token',
    pslLeagueId: 0,
    pslSeasonId: 0,
  },
};