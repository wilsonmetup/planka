// Small fetch wrapper shared by the local sections (Document, Guide and Git).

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

export default request;
