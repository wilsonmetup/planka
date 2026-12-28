import React from 'react';
import PropTypes from 'prop-types';

import { ListTypes } from '../../../../constants/Enums';

import styles from './RelatedCards.module.scss';

const LIST_NAMES = {
  [ListTypes.ARCHIVE]: 'Archivio',
  [ListTypes.TRASH]: 'Cestino',
};

const CardPlace = React.memo(({ card }) => (
  <span className={styles.place}>
    {[card.boardName, card.listName || LIST_NAMES[card.listType]].filter(Boolean).join(' / ')}
  </span>
));

CardPlace.propTypes = {
  card: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
};

export default CardPlace;
