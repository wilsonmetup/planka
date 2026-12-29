// State of the "Guide" section: spaces and page tree, plus the open page; see Obsidian: enviromentclaude-planka-guide.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router';

import selectors from '../../../selectors';
import socket from '../../../api/socket';
import * as api from '../../../api/guides';
import Paths from '../../../constants/Paths';

const SPACE_KEY = 'planka:guides:space';

const ERROR_MESSAGES = {
  'Invalid title': 'Il titolo è vuoto o troppo lungo.',
  'Invalid labels': 'Etichette non valide: al massimo 20, di 50 caratteri.',
  'Invalid parent page': 'La pagina non può stare in quella posizione.',
  'Card not found': 'Card non trovata, oppure non hai accesso alla sua board.',
  'Card already linked': 'Questa card è già collegata.',
  'Page not found': 'Questa pagina non esiste più, oppure è nel cestino.',
  'Item not found': 'Questo elemento non è più nel cestino.',
  'Space not found': 'Questo spazio non esiste più, oppure è nel cestino.',
  'File is too large': 'Il file supera i 2 MB.',
  'Only PDF, TXT, PNG and JPG files are allowed':
    'Si possono allegare solo file PDF, TXT, PNG o JPG.',
  'Invalid file name': 'Il nome del file non è valido.',
  'Attachment not found': 'Questo allegato non esiste più.',
  'Storage limit reached': 'Lo spazio per i file è esaurito.',
  'Only images are allowed': 'Si possono caricare solo immagini PNG, JPEG, GIF, WebP o AVIF.',
};

export const buildPagePath = (id) => Paths.GUIDE_PAGES.replace(':id', id);

export default function useGuides(pageId) {
  const accessToken = useSelector(selectors.selectAccessToken);
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [page, setPage] = useState(null);
  const [isPageMissing, setIsPageMissing] = useState(false);
  const [error, setError] = useState(null);
  const [chosenSpaceId, setChosenSpaceId] = useState(() => window.localStorage.getItem(SPACE_KEY));

  const pageIdRef = useRef(pageId);
  pageIdRef.current = pageId;

  const fail = useCallback((reason) => {
    setError(ERROR_MESSAGES[reason && reason.message] || 'Operazione non riuscita. Riprova.');
  }, []);

  const loadSpaces = useCallback(
    () =>
      api
        .getGuideSpaces(accessToken)
        .then(({ items, included }) => setData({ spaces: items, pages: included.pages })),
    [accessToken],
  );

  const loadPage = useCallback(
    (id) =>
      api.getGuidePage(accessToken, id).then(
        ({ item, included }) => {
          if (pageIdRef.current === id) {
            setPage({ ...item, ...included });
            setIsPageMissing(false);
          }
        },
        (reason) => {
          if (pageIdRef.current === id) {
            if (reason && reason.code === 'E_NOT_FOUND') {
              setPage(null);
              setIsPageMissing(true);
            } else {
              fail(reason);
            }
          }
        },
      ),
    [accessToken, fail],
  );

  useEffect(() => {
    loadSpaces().catch(fail);
  }, [loadSpaces, fail]);

  useEffect(() => {
    setPage(null);
    setIsPageMissing(false);

    if (pageId) {
      loadPage(pageId);
    }
  }, [pageId, loadPage]);

  useEffect(() => {
    const refresh = (change) => {
      loadSpaces().catch(() => {});

      const { current: id } = pageIdRef;
      if (id && (!change || !change.pageId || change.pageId === id)) {
        loadPage(id);
      }
    };

    const handleConnect = () => refresh();

    socket.on('guidesChange', refresh);
    socket.on('connect', handleConnect);

    return () => {
      socket.off('guidesChange', refresh);
      socket.off('connect', handleConnect);
    };
  }, [loadSpaces, loadPage]);

  const spaces = data ? data.spaces : [];
  const pages = useMemo(() => (data ? data.pages : []), [data]);
  const spaceId = page ? page.spaceId : chosenSpaceId;
  const space = spaces.find(({ id }) => id === spaceId) || spaces[0] || null;

  const spacePages = useMemo(
    () => (space ? pages.filter((item) => item.spaceId === space.id) : []),
    [pages, space],
  );

  const currentSpaceId = space && space.id;
  useEffect(() => {
    if (currentSpaceId) {
      window.localStorage.setItem(SPACE_KEY, currentSpaceId);
    }
  }, [currentSpaceId]);

  const run = useCallback(
    async (action) => {
      setError(null);

      try {
        const result = await action();
        await Promise.all([
          loadSpaces(),
          pageIdRef.current ? loadPage(pageIdRef.current) : undefined,
        ]);

        return result;
      } catch (reason) {
        fail(reason);
        return null;
      }
    },
    [loadSpaces, loadPage, fail],
  );

  const chooseSpace = (id) => {
    setChosenSpaceId(id);
    navigate(Paths.GUIDES);
  };

  const createSpace = async (name) => {
    const result = await run(() => api.createGuideSpace(accessToken, { name }));

    if (result) {
      chooseSpace(result.item.id);
    }
  };

  const createPage = async (title, parentId) => {
    const result = await run(() =>
      api.createGuidePage(accessToken, space.id, { title, parentId: parentId || null }),
    );

    if (result) {
      navigate(buildPagePath(result.item.id), { state: { newPageId: result.item.id } });
    }
  };

  const removePage = async () => {
    const { parentId, id } = page;
    setError(null);

    try {
      await api.deleteGuidePage(accessToken, id);
      setChosenSpaceId(page.spaceId);
      navigate(parentId ? buildPagePath(parentId) : Paths.GUIDES);
      await loadSpaces();
    } catch (reason) {
      fail(reason);
    }
  };

  const removeSpace = async () => {
    setError(null);

    try {
      await api.deleteGuideSpace(accessToken, space.id);
      navigate(Paths.GUIDES);
      await loadSpaces();
    } catch (reason) {
      fail(reason);
    }
  };

  const getTrash = useCallback(
    () =>
      api.getGuideTrash(accessToken).catch((reason) => {
        fail(reason);
        return null;
      }),
    [accessToken, fail],
  );

  const restore = async ({ type, id }) => {
    const result = await run(() => api.restoreGuideTrashItem(accessToken, type, id));

    if (result && type === 'space') {
      chooseSpace(id);
    } else if (result) {
      navigate(buildPagePath(id));
    }

    return result;
  };

  // Conflicts are returned instead of shown: the editor keeps the text and offers what to do.
  const publish = async (values) => {
    setError(null);

    try {
      await api.updateGuidePage(accessToken, page.id, values);
      await Promise.all([loadSpaces(), loadPage(page.id)]);
      return 'published';
    } catch (reason) {
      if (reason && reason.code === 'E_CONFLICT') {
        await loadPage(page.id);
        return 'conflict';
      }

      fail(reason);
      return 'error';
    }
  };

  return {
    isLoading: !data,
    data,
    spaces,
    space,
    pages: spacePages,
    page,
    isPageMissing,
    error,
    clearError: () => setError(null),
    chooseSpace,
    createSpace,
    renameSpace: (name) => run(() => api.updateGuideSpace(accessToken, space.id, { name })),
    removeSpace,
    createPage,
    removePage,
    getTrash,
    restore,
    purge: ({ type, id }) => run(() => api.deleteGuideTrashItem(accessToken, type, id)),
    publish,
    setLabels: (labels) => run(() => api.updateGuidePage(accessToken, page.id, { labels })),
    linkCard: (cardId) => run(() => api.linkGuidePageCard(accessToken, page.id, cardId)),
    unlinkCard: (cardId) => run(() => api.unlinkGuidePageCard(accessToken, page.id, cardId)),
    addAttachment: (file) => run(() => api.uploadGuideAttachment(accessToken, page.id, file)),
    removeAttachment: (id) => run(() => api.deleteGuideAttachment(accessToken, id)),
    addComment: (text) => run(() => api.createGuideComment(accessToken, page.id, { text })),
    removeComment: (id) => run(() => api.deleteGuideComment(accessToken, id)),
    getVersion: (number) =>
      api.getGuidePageVersion(accessToken, page.id, number).then(
        ({ item }) => item,
        (reason) => {
          fail(reason);
          return null;
        },
      ),
    uploadImage: (file) =>
      api.uploadGuideImage(accessToken, file).then(
        ({ item }) => item,
        (reason) => {
          fail(reason);
          throw reason;
        },
      ),
  };
}
