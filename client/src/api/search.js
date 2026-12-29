import request from './local-request';

// eslint-disable-next-line import/prefer-default-export
export const searchTexts = (accessToken, query) =>
  request(accessToken, 'GET', `/search?query=${encodeURIComponent(query)}`);
