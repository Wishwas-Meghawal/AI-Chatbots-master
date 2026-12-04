import api from './api';

export const botService = {
  // Fetch list of all active bots for Home grid
  getBots: async () => {
    const response = await api.get('/bots');
    return response.data;
  },

  // Fetch single bot by slug
  getBotBySlug: async (slug) => {
    const response = await api.get('/bots');
    const bots = response.data.data || [];
    const normalized = (slug || '').toLowerCase();
    return bots.find((b) => b.slug === normalized || b.slug.replace(/-bot$/, '') === normalized) || null;
  },
};

export default botService;
