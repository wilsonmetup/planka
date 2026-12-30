import React, { useMemo } from 'react';
import PropTypes from 'prop-types';

import SplitDiff from '../../common/SplitDiff';
import buildPatch from './build-patch';

import styles from './Guides.module.scss';

const Compare = React.memo(({ older, newer }) => {
  const { patch, isTruncated, isTooDifferent } = useMemo(
    () => buildPatch(older.content, newer.content),
    [older.content, newer.content],
  );

  return (
    <section
      aria-label={`Differenze fra ${older.label} e ${newer.label}`}
      className={styles.compare}
    >
      {older.title !== newer.title && (
        <p>
          Titolo: <del>{older.title}</del> <ins>{newer.title}</ins>
        </p>
      )}
      <SplitDiff
        patch={patch}
        leftTitle={older.label}
        rightTitle={newer.label}
        emptyMessage={
          isTooDifferent
            ? 'I due testi sono troppo lunghi e diversi per essere confrontati.'
            : 'Il testo è lo stesso.'
        }
      />
      {isTruncated && (
        <p className={styles.muted}>Le differenze sono molte: è mostrata solo la prima parte.</p>
      )}
    </section>
  );
});

const textShape = PropTypes.shape({
  label: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  content: PropTypes.string.isRequired,
});

Compare.propTypes = {
  older: textShape.isRequired,
  newer: textShape.isRequired,
};

export default Compare;
