// Related cards of the open card; see Obsidian: enviromentclaude-planka-card-correlate.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import selectors from '../../../../selectors';
import socket from '../../../../api/socket';
import * as api from '../../../../api/card-relations';

const ERROR_MESSAGES = {
  'Card not found': 'Card non trovata, oppure non hai accesso alla sua board.',
  'Card already related': 'Questa card è già correlata.',
  'Not enough rights': 'Non hai i permessi per modificare questa card.',
};

export default function useRelatedCards(cardId) {
  const accessToken = useSelector(selectors.selectAccessToken);

  const [cards, setCards] = useState([]);
  const [error, setError] = useState(null);

  const cardIdRef = useRef(cardId);
  cardIdRef.current = cardId;

  const fail = useCallback((reason) => {
    setError(ERROR_MESSAGES[reason && reason.message] || 'Operazione non riuscita. Riprova.');
  }, []);

  const load = useCallback(
    () =>
      api.getRelatedCards(accessToken, cardId).then(({ items }) => {
        if (cardIdRef.current === cardId) {
          setCards(items);
        }
      }),
    [accessToken, cardId],
  );

  useEffect(() => {
    setCards([]);
    setError(null);
    load().catch(fail);

    const handleChange = ({ cardIds }) => {
      if (cardIds.includes(cardId)) {
        load().catch(() => {});
      }
    };

    const handleConnect = () => {
      load().catch(() => {});
    };

    socket.on('cardRelationsChange', handleChange);
    socket.on('connect', handleConnect);

    return () => {
      socket.off('cardRelationsChange', handleChange);
      socket.off('connect', handleConnect);
    };
  }, [cardId, load, fail]);

  const run = useCallback(
    async (action) => {
      setError(null);

      try {
        await action();
        await load();
        return true;
      } catch (reason) {
        fail(reason);
        return false;
      }
    },
    [load, fail],
  );

  const add = useCallback(
    (relatedCardId) => run(() => api.addRelatedCard(accessToken, cardId, relatedCardId)),
    [accessToken, cardId, run],
  );

  const remove = useCallback(
    (relatedCardId) => run(() => api.removeRelatedCard(accessToken, cardId, relatedCardId)),
    [accessToken, cardId, run],
  );

  const search = useCallback(
    (value) => api.searchRelatedCards(accessToken, cardId, value).then(({ items }) => items),
    [accessToken, cardId],
  );

  return { cards, error, add, remove, search };
}
