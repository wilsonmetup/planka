import request from './local-request';

export const getGitRepositories = (accessToken) => request(accessToken, 'GET', '/git-repositories');

export const createGitRepository = (accessToken, data) =>
  request(accessToken, 'POST', '/git-repositories', data);

export const deleteGitRepository = (accessToken, id) =>
  request(accessToken, 'DELETE', `/git-repositories/${id}`);

export const getGitCommits = (accessToken, id) =>
  request(accessToken, 'GET', `/git-repositories/${id}/commits`);

export const getGitCommit = (accessToken, id, hash) =>
  request(accessToken, 'GET', `/git-repositories/${id}/commits/${hash}`);

export const getGitPatch = (accessToken, id, hash, path) =>
  request(
    accessToken,
    'GET',
    `/git-repositories/${id}/commits/${hash}/patch?path=${encodeURIComponent(path)}`,
  );

export const createGitComment = (accessToken, id, hash, data) =>
  request(accessToken, 'POST', `/git-repositories/${id}/commits/${hash}/comments`, data);

export const deleteGitComment = (accessToken, id) =>
  request(accessToken, 'DELETE', `/git-comments/${id}`);
