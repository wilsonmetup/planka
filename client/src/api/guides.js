import request from './local-request';

export const getGuideSpaces = (accessToken) => request(accessToken, 'GET', '/guide-spaces');

export const createGuideSpace = (accessToken, data) =>
  request(accessToken, 'POST', '/guide-spaces', data);

export const updateGuideSpace = (accessToken, id, data) =>
  request(accessToken, 'PATCH', `/guide-spaces/${id}`, data);

export const deleteGuideSpace = (accessToken, id) =>
  request(accessToken, 'DELETE', `/guide-spaces/${id}`);

export const getGuideTrash = (accessToken) => request(accessToken, 'GET', '/guide-trash');

export const restoreGuideTrashItem = (accessToken, type, id) =>
  request(accessToken, 'POST', `/guide-trash/${type}/${id}/restore`, {});

export const deleteGuideTrashItem = (accessToken, type, id) =>
  request(accessToken, 'DELETE', `/guide-trash/${type}/${id}`);

export const createGuidePage = (accessToken, spaceId, data) =>
  request(accessToken, 'POST', `/guide-spaces/${spaceId}/pages`, data);

export const getGuidePage = (accessToken, id) => request(accessToken, 'GET', `/guide-pages/${id}`);

export const updateGuidePage = (accessToken, id, data) =>
  request(accessToken, 'PATCH', `/guide-pages/${id}`, data);

export const deleteGuidePage = (accessToken, id) =>
  request(accessToken, 'DELETE', `/guide-pages/${id}`);

export const getGuidePageVersion = (accessToken, id, number) =>
  request(accessToken, 'GET', `/guide-pages/${id}/versions/${number}`);

export const linkGuidePageCard = (accessToken, id, cardId) =>
  request(accessToken, 'PUT', `/guide-pages/${id}/cards/${cardId}`, {});

export const unlinkGuidePageCard = (accessToken, id, cardId) =>
  request(accessToken, 'DELETE', `/guide-pages/${id}/cards/${cardId}`);

export const createGuideComment = (accessToken, pageId, data) =>
  request(accessToken, 'POST', `/guide-pages/${pageId}/comments`, data);

export const deleteGuideComment = (accessToken, id) =>
  request(accessToken, 'DELETE', `/guide-comments/${id}`);

export const uploadGuideAttachment = (accessToken, pageId, file) => {
  const formData = new FormData();
  formData.append('file', file, file.name);

  return request(accessToken, 'POST', `/guide-pages/${pageId}/attachments`, formData);
};

export const deleteGuideAttachment = (accessToken, id) =>
  request(accessToken, 'DELETE', `/guide-attachments/${id}`);

export const uploadGuideImage = (accessToken, file) => {
  const formData = new FormData();
  formData.append('file', file, file.name);

  return request(accessToken, 'POST', '/guide-images', formData);
};
