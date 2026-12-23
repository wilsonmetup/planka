import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import { parsePatch } from './diff';

import styles from './Git.module.scss';

const renderSide = (side, changedClassName) => {
  const className = classNames(side && side.isChanged && changedClassName, !side && styles.absent);

  return (
    <>
      <td className={classNames(styles.lineNumber, className)}>{side && side.number}</td>
      <td className={classNames(styles.line, className)}>{side && side.text}</td>
    </>
  );
};

const SplitDiff = React.memo(({ patch, isBinary, isTruncated }) => {
  const rows = useMemo(() => parsePatch(patch), [patch]);

  if (rows.length === 0) {
    return (
      <p className={styles.hint}>
        {isBinary
          ? 'File binario: le modifiche non si possono mostrare.'
          : 'Il contenuto del file non cambia: è nuovo e vuoto, spostato o con permessi diversi.'}
      </p>
    );
  }

  return (
    <>
      <table className={styles.diff}>
        <colgroup>
          <col className={styles.lineNumberColumn} />
          <col />
          <col className={styles.lineNumberColumn} />
          <col />
        </colgroup>
        <thead className={styles.srOnly}>
          <tr>
            <th colSpan="2">Prima</th>
            <th colSpan="2">Dopo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <tr key={index}>
              {row.hunk ? (
                <td colSpan="4" className={styles.hunk}>
                  {row.hunk}
                </td>
              ) : (
                <>
                  {renderSide(row.left, styles.removed)}
                  {renderSide(row.right, styles.added)}
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {isTruncated && (
        <p className={styles.hint}>Il file è molto lungo: è mostrata solo la prima parte.</p>
      )}
    </>
  );
});

SplitDiff.propTypes = {
  patch: PropTypes.string.isRequired,
  isBinary: PropTypes.bool.isRequired,
  isTruncated: PropTypes.bool.isRequired,
};

export default SplitDiff;
