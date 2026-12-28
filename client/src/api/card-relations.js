import request from './local-request';

export const getRelatedCards = (accessToken, cardId) =>
  request(accessToken, 'GET', `/cards/${cardId}/related-cards`);

export const searchRelatedCards = (accessToken, cardId, search) =>
  request(
    accessToken,
    'GET',
    `/cards/${cardId}/related-cards/search?search=${encodeURIComponent(search)}`,
  );

export const addRelatedCard = (accessToken, cardId, relatedCardId) =>
  request(accessToken, 'PUT', `/cards/${cardId}/related-cards/${relatedCardId}`, {});

export const removeRelatedCard = (accessToken, cardId, relatedCardId) =>
  request(accessToken, 'DELETE', `/cards/${cardId}/related-cards/${relatedCardId}`);
