import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import { formatAge, formatDate } from './format';

import styles from './Git.module.scss';

const LANE_WIDTH = 12;
const ROW_HEIGHT = 30;
const MAX_LANES = 14;
const COLORS = ['#c99a1e', '#4c94dd', '#3f9f57', '#dd6552', '#a274dd', '#2f9f98'];

const REF_CLASS_NAMES = {
  head: styles.refHead,
  local: styles.refLocal,
  remote: styles.refRemote,
  tag: styles.refTag,
};

const REF_TITLES = {
  head: 'Ramo attivo',
  local: 'Ramo locale',
  remote: 'Ramo remoto',
  tag: 'Etichetta',
};

const getX = (lane) => 8 + lane * LANE_WIDTH;
const getColor = (lane) => COLORS[lane % COLORS.length];

const CommitRow = React.memo(({ commit, row, laneCount, commentCount, isSelected, onSelect }) => {
  const width = getX(Math.min(laneCount, MAX_LANES));

  return (
    <li>
      <button
        type="button"
        aria-current={isSelected}
        className={classNames(styles.commit, isSelected && styles.commitSelected)}
        onClick={() => onSelect(commit.hash)}
      >
        {row && (
          <svg aria-hidden="true" width={width} height={ROW_HEIGHT} className={styles.graph}>
            {row.edges.map(([from, fromY, to, toY]) => {
              const middle = ((fromY + toY) * ROW_HEIGHT) / 4;

              return (
                <path
                  key={`${from}:${fromY}:${to}:${toY}`}
                  d={`M${getX(from)} ${(fromY * ROW_HEIGHT) / 2}C${getX(from)} ${middle} ${getX(to)} ${middle} ${getX(to)} ${(toY * ROW_HEIGHT) / 2}`}
                  fill="none"
                  stroke={getColor(Math.max(from, to))}
                  strokeWidth="2"
                />
              );
            })}
            <circle cx={getX(row.lane)} cy={ROW_HEIGHT / 2} r="4.5" fill={getColor(row.lane)} />
          </svg>
        )}
        <span className={styles.hash}>{commit.hash.slice(0, 7)}</span>
        {commit.refs.map(({ type, name }) => (
          <span
            key={`${type}:${name}`}
            title={`${REF_TITLES[type]}: ${name}`}
            className={classNames(styles.ref, REF_CLASS_NAMES[type])}
          >
            {name}
          </span>
        ))}
        <span className={styles.subject}>{commit.subject}</span>
        {commentCount > 0 && (
          <span className={styles.commentCount}>
            {commentCount === 1 ? '1 commento' : `${commentCount} commenti`}
          </span>
        )}
        <span className={styles.author}>{commit.authorName}</span>
        <span className={styles.age} title={formatDate(commit.authoredAt)}>
          {formatAge(commit.authoredAt)}
        </span>
      </button>
    </li>
  );
});

CommitRow.propTypes = {
  /* eslint-disable react/forbid-prop-types */
  commit: PropTypes.object.isRequired,
  row: PropTypes.object,
  /* eslint-enable react/forbid-prop-types */
  laneCount: PropTypes.number.isRequired,
  commentCount: PropTypes.number.isRequired,
  isSelected: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
};

CommitRow.defaultProps = {
  row: null,
};

export default CommitRow;
