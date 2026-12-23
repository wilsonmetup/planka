// State of the "Git" section: repositories, commits of the open one and the selected commit; see Obsidian: enviromentclaude-planka-git.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router';

import selectors from '../../../selectors';
import socket from '../../../api/socket';
import * as api from '../../../api/git';
import Paths from '../../../constants/Paths';

const REPOSITORY_KEY = 'planka:git:repository';

const ERROR_MESSAGES = {
  'Invalid path': 'Scrivi il percorso completo della cartella, che inizia con «/».',
  'Repository not readable':
    'Planka non riesce a leggere un repository Git in questo percorso. Controlla il percorso; se è giusto, la sua cartella .git va collegata al container di Planka.',
  'Repository already added': 'Questo repository c’è già.',
  'Repository not found': 'Questo repository non c’è più.',
  'Commit not found': 'Questo commit non esiste nel repository.',
  'Comment not found': 'Il commento era già stato eliminato.',
};

export const buildCommitPath = (repositoryId, hash) =>
  Paths.GIT_COMMITS.replace(':id', repositoryId).replace(':hash', hash);

export default function useGit(routeRepositoryId, hash) {
  const accessToken = useSelector(selectors.selectAccessToken);
  const navigate = useNavigate();

  const [repositories, setRepositories] = useState(null);
  const [chosenId, setChosenId] = useState(() => window.localStorage.getItem(REPOSITORY_KEY));
  const [log, setLog] = useState(null);
  const [commit, setCommit] = useState(null);
  const [error, setError] = useState(null);

  const repository =
    (repositories || []).find(({ id }) => id === (routeRepositoryId || chosenId)) ||
    (!routeRepositoryId && repositories && repositories[0]) ||
    null;

  const repositoryId = repository && repository.id;
  const selectionRef = useRef({});
  selectionRef.current = { repositoryId, hash };

  const fail = useCallback((reason) => {
    setError(ERROR_MESSAGES[reason && reason.message] || 'Operazione non riuscita. Riprova.');
  }, []);

  const loadRepositories = useCallback(
    () => api.getGitRepositories(accessToken).then(({ items }) => setRepositories(items)),
    [accessToken],
  );

  const loadLog = useCallback(
    async (id) => {
      const { items, included } = await api.getGitCommits(accessToken, id);

      if (selectionRef.current.repositoryId === id) {
        setLog({ repositoryId: id, commits: items, ...included });
      }
    },
    [accessToken],
  );

  const loadCommit = useCallback(
    async (id, commitHash) => {
      const { item, included } = await api.getGitCommit(accessToken, id, commitHash);
      const { current } = selectionRef;

      if (current.repositoryId === id && current.hash === commitHash) {
        setCommit({ ...item, ...included, repositoryId: id });
      }
    },
    [accessToken],
  );

  useEffect(() => {
    loadRepositories().catch(fail);
  }, [loadRepositories, fail]);

  useEffect(() => {
    setLog(null);

    if (repositoryId) {
      window.localStorage.setItem(REPOSITORY_KEY, repositoryId);
      setChosenId(repositoryId);
      loadLog(repositoryId).catch(fail);
    }
  }, [repositoryId, loadLog, fail]);

  useEffect(() => {
    setError(null);

    if (repositoryId && hash) {
      loadCommit(repositoryId, hash).catch((reason) => {
        if (selectionRef.current.hash === hash) {
          setCommit(null);
          fail(reason);
        }
      });
    } else {
      setCommit(null);
    }
  }, [repositoryId, hash, loadCommit, fail]);

  const refresh = useCallback(async () => {
    const { current } = selectionRef;

    await Promise.all([
      loadRepositories(),
      current.repositoryId && loadLog(current.repositoryId),
      current.repositoryId && current.hash && loadCommit(current.repositoryId, current.hash),
    ]);
  }, [loadRepositories, loadLog, loadCommit]);

  useEffect(() => {
    const handleChange = () => {
      refresh().catch(() => {});
    };

    socket.on('gitChange', handleChange);
    socket.on('connect', handleChange);

    return () => {
      socket.off('gitChange', handleChange);
      socket.off('connect', handleChange);
    };
  }, [refresh]);

  const run = async (action) => {
    setError(null);

    try {
      const result = await action();
      await refresh();
      return result;
    } catch (reason) {
      fail(reason);
      return null;
    }
  };

  const chooseRepository = (id) => {
    setChosenId(id);
    navigate(Paths.GIT);
  };

  const addRepository = async (path) => {
    const result = await run(() => api.createGitRepository(accessToken, { path }));

    if (result) {
      chooseRepository(result.item.id);
    }

    return result;
  };

  const removeRepository = async () => {
    setError(null);

    try {
      await api.deleteGitRepository(accessToken, repositoryId);
      navigate(Paths.GIT);
      await loadRepositories();
    } catch (reason) {
      fail(reason);
    }
  };

  const loadPatch = useCallback(
    (path) => api.getGitPatch(accessToken, repositoryId, hash, path).then(({ item }) => item),
    [accessToken, repositoryId, hash],
  );

  return {
    isLoading: !repositories,
    repositories: repositories || [],
    repository,
    log: log && log.repositoryId === repositoryId ? log : null,
    commit: commit && commit.hash === hash && commit.repositoryId === repositoryId ? commit : null,
    error,
    clearError: () => setError(null),
    refresh: () => run(async () => true),
    chooseRepository,
    addRepository,
    removeRepository,
    selectCommit: (commitHash) => navigate(buildCommitPath(repositoryId, commitHash)),
    closeCommit: () => navigate(Paths.GIT),
    loadPatch,
    addComment: (text) =>
      run(() => api.createGitComment(accessToken, repositoryId, hash, { text })),
    removeComment: (id) => run(() => api.deleteGitComment(accessToken, id)),
  };
}
