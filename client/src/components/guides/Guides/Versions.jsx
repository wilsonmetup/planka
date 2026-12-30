import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import { formatDate, getAuthorName } from './Author';

import styles from './Guides.module.scss';

const getDefaultCompared = (page, shownVersion) =>
  shownVersion === page.version
    ? Math.max(
        ...page.versions.map(({ number }) => number).filter((number) => number < shownVersion),
      )
    : page.version;

const Versions = React.memo(
  ({ page, shownVersion, comparedVersion, onSelect, onCompare, onRestore }) => (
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
      {page.versions.length > 1 && (
        <div className={styles.versionActions}>
          <button
            type="button"
            aria-expanded={!!comparedVersion}
            className={styles.button}
            onClick={() =>
              onCompare(comparedVersion ? null : getDefaultCompared(page, shownVersion))
            }
          >
            {comparedVersion ? 'Chiudi il confronto' : 'Confronta'}
          </button>
          {comparedVersion && (
            <label htmlFor="guide-compared" className={styles.parentField}>
              Versione {shownVersion} con
              <select
                id="guide-compared"
                className={styles.select}
                value={comparedVersion}
                onChange={(event) => onCompare(Number(event.target.value))}
              >
                {page.versions
                  .filter(({ number }) => number !== shownVersion)
                  .map(({ id, number }) => (
                    <option key={id} value={number}>
                      {`Versione ${number}${number === page.version ? ' (attuale)' : ''}`}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {shownVersion !== page.version && (
            <button type="button" className={styles.button} onClick={onRestore}>
              Ripristina la versione {shownVersion}
            </button>
          )}
        </div>
      )}
    </section>
  ),
);

Versions.propTypes = {
  page: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  shownVersion: PropTypes.number.isRequired,
  comparedVersion: PropTypes.number,
  onSelect: PropTypes.func.isRequired,
  onCompare: PropTypes.func.isRequired,
  onRestore: PropTypes.func.isRequired,
};

Versions.defaultProps = {
  comparedVersion: undefined,
};

export default Versions;
