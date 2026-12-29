import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import selectors from '../../../selectors';
import socket from '../../../api/socket';
import {
  createDocumentNode,
  deleteDocumentNode,
  getDocumentNode,
  getDocumentNodes,
  updateDocumentNode,
  uploadDocumentFile,
} from '../../../api/document-nodes';

const EXPANDED_KEY = 'planka:documents:expanded';
const MARKDOWN_FILE_REGEX = /\.(md|markdown|txt)$/i;
const STORED_FILE_REGEX = /\.(pdf|html?)$/i;

const readExpanded = () => {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(EXPANDED_KEY)) || []);
  } catch {
    return new Set();
  }
};

export const sortNodes = (nodes) =>
  [...nodes].sort((a, b) => {
    if ((a.type === 'folder') !== (b.type === 'folder')) {
      return a.type === 'folder' ? -1 : 1;
    }

    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });

export default function useDocuments() {
  const accessToken = useSelector(selectors.selectAccessToken);

  const [nodes, setNodes] = useState(null);
  const [error, setError] = useState(null);
  const [expandedIds, setExpandedIds] = useState(readExpanded);
  const [selectedId, setSelectedId] = useState(null);
  const [tabIds, setTabIds] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [files, setFiles] = useState({});

  const filesRef = useRef(files);
  filesRef.current = files;

  const nodesById = useMemo(
    () => Object.fromEntries((nodes || []).map((node) => [node.id, node])),
    [nodes],
  );

  const childrenByParentId = useMemo(
    () =>
      (nodes || []).reduce((result, node) => {
        const key = node.parentId || 'root';
        (result[key] = result[key] || []).push(node);
        return result;
      }, {}),
    [nodes],
  );

  const getChildren = useCallback(
    (parentId) => sortNodes(childrenByParentId[parentId || 'root'] || []),
    [childrenByParentId],
  );

  const getPath = useCallback(
    (id) => {
      const path = [];
      for (let node = nodesById[id]; node && path.length < 64; node = nodesById[node.parentId]) {
        path.unshift(node);
      }
      return path;
    },
    [nodesById],
  );

  const fail = useCallback((err) => {
    setError((err && err.message) || 'Operazione non riuscita');
  }, []);

  const refresh = useCallback(
    () =>
      getDocumentNodes(accessToken)
        .then(({ items }) => setNodes(items))
        .catch(fail),
    [accessToken, fail],
  );

  const loadFile = useCallback(
    (id) =>
      getDocumentNode(accessToken, id).then(({ item }) =>
        setFiles((prev) => ({
          ...prev,
          [id]: { content: item.content, savedContent: item.content, status: 'saved' },
        })),
      ),
    [accessToken],
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handleChange = () => {
      refresh();
      Object.entries(filesRef.current).forEach(([id, file]) => {
        if (file.content === file.savedContent) {
          loadFile(id).catch(() => {});
        }
      });
    };

    socket.on('documentNodesChange', handleChange);
    return () => socket.off('documentNodesChange', handleChange);
  }, [refresh, loadFile]);

  useEffect(() => {
    if (!nodes) {
      return;
    }

    setTabIds((prev) => prev.filter((id) => nodesById[id]));
    setActiveTabId((prev) => (prev && !nodesById[prev] ? null : prev));
  }, [nodes, nodesById]);

  useEffect(() => {
    window.localStorage.setItem(EXPANDED_KEY, JSON.stringify([...expandedIds]));
  }, [expandedIds]);

  const toggleExpanded = useCallback((id, force) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (force ?? !next.has(id)) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const targetFolderId = useMemo(() => {
    const selected = nodesById[selectedId];
    if (!selected) {
      return null;
    }
    return selected.type === 'folder' ? selected.id : selected.parentId;
  }, [nodesById, selectedId]);

  const openNode = useCallback(
    (node) => {
      setSelectedId(node.id);

      if (node.type === 'folder') {
        toggleExpanded(node.id);
        return;
      }

      setTabIds((prev) => (prev.includes(node.id) ? prev : [...prev, node.id]));
      setActiveTabId(node.id);

      if (node.type === 'markdown' && !filesRef.current[node.id]) {
        loadFile(node.id).catch(fail);
      }
    },
    [toggleExpanded, loadFile, fail],
  );

  const revealNode = useCallback(
    (id) => {
      const path = getPath(id);
      const node = path.pop();

      if (!node) {
        fail({ message: 'Questo file non esiste più' });
        return;
      }

      path.forEach((folder) => toggleExpanded(folder.id, true));

      if (node.type === 'folder') {
        setSelectedId(node.id);
        toggleExpanded(node.id, true);
      } else {
        openNode(node);
      }
    },
    [getPath, toggleExpanded, openNode, fail],
  );

  const closeTab = useCallback((id) => {
    const file = filesRef.current[id];

    // eslint-disable-next-line no-alert
    if (file && file.content !== file.savedContent && !window.confirm('Chiudere senza salvare?')) {
      return;
    }

    setTabIds((prev) => {
      const next = prev.filter((tabId) => tabId !== id);
      setActiveTabId((active) => (active === id ? next[next.length - 1] || null : active));
      return next;
    });
    setFiles((prev) => {
      const { [id]: removed, ...rest } = prev;
      return rest;
    });
  }, []);

  const createNode = useCallback(
    (type, name, parentId, content) =>
      createDocumentNode(accessToken, { type, name, parentId, content })
        .then(({ item }) => {
          if (parentId) {
            toggleExpanded(parentId, true);
          }
          return refresh().then(() => item);
        })
        .then((item) => {
          if (item.type === 'markdown') {
            openNode(item);
          } else {
            setSelectedId(item.id);
          }
          return item;
        })
        .catch((err) => {
          fail(err);
          return null;
        }),
    [accessToken, refresh, openNode, toggleExpanded, fail],
  );

  const updateNode = useCallback(
    (id, data) =>
      updateDocumentNode(accessToken, id, data)
        .then(() => refresh())
        .catch(fail),
    [accessToken, refresh, fail],
  );

  const removeNode = useCallback(
    (node) => {
      const question =
        node.type === 'folder'
          ? `Eliminare la cartella «${node.name}» con tutto il suo contenuto?`
          : `Eliminare «${node.name}»?`;

      // eslint-disable-next-line no-alert
      if (!window.confirm(question)) {
        return;
      }

      deleteDocumentNode(accessToken, node.id).then(refresh).catch(fail);
    },
    [accessToken, refresh, fail],
  );

  const changeContent = useCallback((id, content) => {
    setFiles((prev) => ({
      ...prev,
      [id]: { ...prev[id], content, status: 'dirty' },
    }));
  }, []);

  const saveFile = useCallback(
    (id) => {
      const file = filesRef.current[id];

      if (!file || file.content === file.savedContent) {
        return Promise.resolve();
      }

      const { content } = file;
      setFiles((prev) => ({ ...prev, [id]: { ...prev[id], status: 'saving' } }));

      return updateDocumentNode(accessToken, id, { content })
        .then(() =>
          setFiles((prev) => ({
            ...prev,
            [id]: {
              ...prev[id],
              savedContent: content,
              status: prev[id].content === content ? 'saved' : 'dirty',
            },
          })),
        )
        .catch((err) => {
          setFiles((prev) => ({ ...prev, [id]: { ...prev[id], status: 'error' } }));
          fail(err);
        });
    },
    [accessToken, fail],
  );

  const uploadFiles = useCallback(
    async (fileList, parentId) => {
      const uploaded = [];

      // eslint-disable-next-line no-restricted-syntax
      for (const file of fileList) {
        try {
          if (
            file.type.startsWith('image/') ||
            file.type === 'application/pdf' ||
            STORED_FILE_REGEX.test(file.name)
          ) {
            // eslint-disable-next-line no-await-in-loop
            const { item } = await uploadDocumentFile(accessToken, parentId, file);
            uploaded.push(item);
          } else if (MARKDOWN_FILE_REGEX.test(file.name)) {
            // eslint-disable-next-line no-await-in-loop
            const content = await file.text();
            // eslint-disable-next-line no-await-in-loop
            const { item } = await createDocumentNode(accessToken, {
              type: 'markdown',
              name: file.name.replace(/\.(markdown|txt)$/i, '.md'),
              parentId,
              content,
            });
            uploaded.push(item);
          } else {
            fail({ message: `«${file.name}»: sono ammessi solo immagini, PDF, HTML e file .md` });
          }
        } catch (err) {
          fail(err);
        }
      }

      if (parentId) {
        toggleExpanded(parentId, true);
      }

      await refresh();
      return uploaded;
    },
    [accessToken, refresh, toggleExpanded, fail],
  );

  return {
    nodes,
    nodesById,
    error,
    clearError: () => setError(null),
    expandedIds,
    selectedId,
    setSelectedId,
    tabIds,
    activeTabId,
    setActiveTabId,
    files,
    targetFolderId,
    getChildren,
    getPath,
    toggleExpanded,
    openNode,
    revealNode,
    closeTab,
    createNode,
    updateNode,
    removeNode,
    changeContent,
    saveFile,
    uploadFiles,
  };
}
