import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import selectors from '../../../selectors';
import { searchTexts } from '../../../api/search';

const DELAY = 200;
const MIN_LENGTH = 2;

export default (query) => {
  const accessToken = useSelector(selectors.selectAccessToken);
  const [state, setState] = useState({ status: 'idle', items: [], total: 0 });
  const value = query.trim();

  useEffect(() => {
    if (value.length < MIN_LENGTH) {
      setState({ status: 'idle', items: [], total: 0 });
      return undefined;
    }

    let isActual = true;
    setState((prev) => ({ ...prev, status: 'loading' }));

    const timeout = setTimeout(() => {
      searchTexts(accessToken, value).then(
        ({ items, total }) => isActual && setState({ status: 'ready', items, total }),
        () => isActual && setState({ status: 'error', items: [], total: 0 }),
      );
    }, DELAY);

    return () => {
      isActual = false;
      clearTimeout(timeout);
    };
  }, [accessToken, value]);

  return state;
};
