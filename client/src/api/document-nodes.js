import Config from '../constants/Config';

const request = (accessToken, method, url, body) => {
  const isForm = body instanceof FormData;

  return fetch(`${Config.BASE_PATH}/api${url}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body && !isForm && { 'Content-Type': 'application/json' }),
    },
    body: body && (isForm ? body : JSON.stringify(body)),
    credentials: 'include',
  }).then(async (response) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw data;
    }

    return data;
  });
};

export const getDocumentNodes = (accessToken) => request(accessToken, 'GET', '/document-nodes');

export const getDocumentNode = (accessToken, id) =>
  request(accessToken, 'GET', `/document-nodes/${id}`);

export const createDocumentNode = (accessToken, data) =>
  request(accessToken, 'POST', '/document-nodes', data);

export const updateDocumentNode = (accessToken, id, data) =>
  request(accessToken, 'PATCH', `/document-nodes/${id}`, data);

export const deleteDocumentNode = (accessToken, id) =>
  request(accessToken, 'DELETE', `/document-nodes/${id}`);

export const uploadDocumentFile = (accessToken, parentId, file) => {
  const formData = new FormData();

  if (parentId) {
    formData.append('parentId', parentId);
  }

  formData.append('file', file, file.name);

  return request(accessToken, 'POST', '/document-nodes/files', formData);
};
