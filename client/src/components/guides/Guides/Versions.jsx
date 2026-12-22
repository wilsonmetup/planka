import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import { formatDate, getAuthorName } from './Author';

import styles from './Guides.module.scss';

const Versions = React.memo(({ page, shownVersion, onSelect, onRestore }) => (
  <section className={styles.versions} aria-label="Versioni">
    <ol className={styles.versionList}>
      {page.versions.map((version) => (
        <li key={version.id}>
          <button
            type="button"
            aria-pressed={shownVersion === version.number}
            className={classNames(
              styles.version,
              shownVersion === version.number && styles.versionActive,
            )}
            onClick={() => onSelect(version.number)}
          >
            Versione {version.number}
            {version.number === page.version && ' (attuale)'}
            <span className={styles.muted}>
              {getAuthorName(page.users.find(({ id }) => id === version.userId))},{' '}
              {formatDate(version.createdAt)}
            </span>
          </button>
        </li>
      ))}
    </ol>
    {shownVersion !== page.version && (
      <button type="button" className={styles.button} onClick={onRestore}>
        Ripristina la versione {shownVersion}
      </button>
    )}
  </section>
));

Versions.propTypes = {
  page: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  shownVersion: PropTypes.number.isRequired,
  onSelect: PropTypes.func.isRequired,
  onRestore: PropTypes.func.isRequired,
};

export default Versions;
