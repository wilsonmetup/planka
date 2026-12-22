import React from 'react';
import PropTypes from 'prop-types';

import styles from './Guides.module.scss';

const getInitials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0])
    .join('');

const Author = React.memo(({ user }) =>
  user && user.avatar ? (
    <img src={user.avatar.thumbnailUrls.cover180} alt="" className={styles.avatar} />
  ) : (
    <span aria-hidden="true" className={styles.avatar}>
      {user ? getInitials(user.name) : '?'}
    </span>
  ),
);

Author.propTypes = {
  user: PropTypes.object, // eslint-disable-line react/forbid-prop-types
};

Author.defaultProps = {
  user: undefined,
};

export const getAuthorName = (user) => (user ? user.name : 'Utente eliminato');

export const formatDate = (value) =>
  new Date(value).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' });

export default Author;
