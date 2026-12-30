// Two versions of a text side by side, from a patch in unified format.

import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import { parsePatch } from './parse-patch';

import styles from './SplitDiff.module.scss';

const renderSide = (side, changedClassName) => {
  const className = classNames(side && side.isChanged && changedClassName, !side && styles.absent);

  return (
    <>
      <td className={classNames(styles.lineNumber, className)}>{side && side.number}</td>
      <td className={classNames(styles.line, className)}>{side && side.text}</td>
    </>
  );
};

const SplitDiff = React.memo(({ patch, leftTitle, rightTitle, emptyMessage }) => {
  const rows = useMemo(() => parsePatch(patch), [patch]);

  if (rows.length === 0) {
    return <p className={styles.empty}>{emptyMessage}</p>;
  }

  return (
    <table className={styles.wrapper}>
      <colgroup>
        <col className={styles.lineNumberColumn} />
        <col />
        <col className={styles.lineNumberColumn} />
        <col />
      </colgroup>
      <thead className={leftTitle ? styles.titles : styles.srOnly}>
        <tr>
          <th colSpan="2">{leftTitle || 'Prima'}</th>
          <th colSpan="2">{rightTitle || 'Dopo'}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          // eslint-disable-next-line react/no-array-index-key
          <tr key={index}>
            {row.hunk ? (
              <td colSpan="4" className={styles.hunk}>
                {leftTitle ? `Dalla riga ${row.hunk.match(/\+(\d+)/)[1]}` : row.hunk}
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
  );
});

SplitDiff.propTypes = {
  patch: PropTypes.string.isRequired,
  leftTitle: PropTypes.string,
  rightTitle: PropTypes.string,
  emptyMessage: PropTypes.string.isRequired,
};

SplitDiff.defaultProps = {
  leftTitle: undefined,
  rightTitle: undefined,
};

export default SplitDiff;
