import React, { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router';
import { Icon } from 'semantic-ui-react';

import Paths from '../../../../constants/Paths';
import CardPlace from './CardPlace';
import SearchField from './SearchField';
import useRelatedCards from './useRelatedCards';

import styles from './RelatedCards.module.scss';

const RelatedCards = React.memo(({ cardId, canEdit }) => {
  const { cards, error, add, remove, search } = useRelatedCards(cardId);
  const [isSearchOpened, setIsSearchOpened] = useState(false);

  useEffect(() => {
    setIsSearchOpened(false);
  }, [cardId, canEdit]);

  const handleSearchClose = useCallback(() => {
    setIsSearchOpened(false);
  }, []);

  if (!canEdit && cards.length === 0) {
    return null;
  }

  return (
    <section className={styles.wrapper} aria-label="Card correlate">
      <Icon name="exchange" className={styles.icon} />
      <div className={styles.header}>Card</div>
      {cards.length > 0 && (
        <ul className={styles.cards}>
          {cards.map((card) => (
            <li key={card.id} className={styles.card}>
              <Link to={Paths.CARDS.replace(':id', card.id)} className={styles.link}>
                <span className={styles.name}>{card.name}</span>
                <CardPlace card={card} />
              </Link>
              {canEdit && (
                <button
                  type="button"
                  aria-label={`Togli ${card.name} dalle card correlate`}
                  title="Togli"
                  className={styles.removeButton}
                  onClick={() => remove(card.id)}
                >
                  <Icon fitted name="close" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit &&
        (isSearchOpened ? (
          <SearchField onSearch={search} onSelect={add} onClose={handleSearchClose} />
        ) : (
          <button
            type="button"
            className={styles.addButton}
            onClick={() => setIsSearchOpened(true)}
          >
            Aggiungi una card correlata
          </button>
        ))}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  );
});

RelatedCards.propTypes = {
  cardId: PropTypes.string.isRequired,
  canEdit: PropTypes.bool.isRequired,
};

export default RelatedCards;
