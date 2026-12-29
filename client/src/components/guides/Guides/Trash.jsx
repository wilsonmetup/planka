// Trash of the guides: who deleted what, until when it can be restored.

import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { Loader } from 'semantic-ui-react';

import selectors from '../../../selectors';
import { UserRoles } from '../../../constants/Enums';
import { formatDate, getAuthorName } from './Author';

import styles from './Guides.module.scss';

const describe = ({ type, spaceName, pagesTotal }) => {
  if (type === 'space') {
    return `Spazio, pagine: ${pagesTotal}`;
  }

  return pagesTotal > 1
    ? `Pagina di «${spaceName}», sottopagine: ${pagesTotal - 1}`
    : `Pagina di «${spaceName}»`;
};

const Trash = React.memo(({ guides, onClose }) => {
  const { data, getTrash } = guides;
  const currentUser = useSelector(selectors.selectCurrentUser);
  const [trash, setTrash] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isActual = true;

    getTrash().then((result) => {
      if (isActual && result) {
        setTrash(result);
      }
    });

    return () => {
      isActual = false;
    };
  }, [data, getTrash]);

  const handleRestore = async (item) => {
    setIsBusy(true);
    const result = await guides.restore(item);
    setIsBusy(false);

    if (result) {
      onClose();
    }
  };

  const handlePurge = async (item) => {
    if (
      // eslint-disable-next-line no-alert
      window.confirm(`Eliminare per sempre «${item.title}»? Non si può annullare.`)
    ) {
      setIsBusy(true);
      await guides.purge(item);
      setIsBusy(false);
    }
  };

  return (
    <div className={classNames(styles.main, styles.mainWide)}>
      <h1 className={styles.trashTitle}>Cestino</h1>
      <p className={styles.muted}>
        Pagine e spazi eliminati restano qui 30 giorni, poi vengono cancellati per sempre.
      </p>
      {!trash && !guides.error && <Loader active inline="centered" className={styles.loader} />}
      {trash && trash.items.length === 0 && <p>Il cestino è vuoto.</p>}
      {trash && trash.items.length > 0 && (
        <ul className={styles.trashList}>
          {trash.items.map((item) => (
            <li key={`${item.type}-${item.id}`} className={styles.trashItem}>
              <div className={styles.trashText}>
                <strong>{item.title}</strong>
                <div className={styles.muted}>{describe(item)}</div>
                <div className={styles.muted}>
                  Eliminato da{' '}
                  {getAuthorName(
                    trash.included.users.find(({ id }) => id === item.deletedByUserId),
                  )}{' '}
                  il {formatDate(item.deletedAt)}. Recuperabile fino al {formatDate(item.purgeAt)}.
                </div>
              </div>
              <button
                type="button"
                disabled={isBusy}
                aria-label={`Ripristina ${item.title}`}
                className={styles.button}
                onClick={() => handleRestore(item)}
              >
                Ripristina
              </button>
              {currentUser.role === UserRoles.ADMIN && (
                <button
                  type="button"
                  disabled={isBusy}
                  aria-label={`Elimina per sempre ${item.title}`}
                  className={styles.button}
                  onClick={() => handlePurge(item)}
                >
                  Elimina per sempre
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

Trash.propTypes = {
  guides: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  onClose: PropTypes.func.isRequired,
};

export default Trash;
