import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import buildGraph from './graph';
import CommitRow from './CommitRow';

import styles from './Git.module.scss';

const PAGE_SIZE = 150;

const CommitList = React.memo(({ log, filter, selectedHash, onSelect }) => {
  const { commits, commentCounts, isTruncated } = log;
  const [limit, setLimit] = useState(PAGE_SIZE);
  const listRef = useRef(null);

  const graph = useMemo(() => buildGraph(commits), [commits]);

  const items = useMemo(() => {
    const query = filter.trim().toLowerCase();
    const all = commits.map((commit, index) => ({ commit, row: graph.rows[index] }));

    return query
      ? all
          .filter(({ commit }) =>
            [commit.subject, commit.authorName, commit.hash, ...commit.refs.map(({ name }) => name)]
              .join('\n')
              .toLowerCase()
              .includes(query),
          )
          .map(({ commit }) => ({ commit, row: null }))
      : all;
  }, [commits, graph, filter]);

  const selectedIndex = items.findIndex(({ commit }) => commit.hash === selectedHash);
  const visibleCount = Math.max(limit, selectedIndex + 50);

  useEffect(() => {
    const element = listRef.current.querySelector('[aria-current="true"]');

    if (element) {
      element.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedHash]);

  const handleScroll = ({ currentTarget }) => {
    const { scrollTop, clientHeight, scrollHeight } = currentTarget;

    if (visibleCount < items.length && scrollTop + clientHeight > scrollHeight - 600) {
      setLimit(visibleCount + PAGE_SIZE);
    }
  };

  const handleKeyDown = (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];

    if (!step) {
      return;
    }

    event.preventDefault();
    const buttons = [...listRef.current.querySelectorAll('button')];
    const next = buttons[buttons.indexOf(document.activeElement) + step];

    if (next) {
      next.focus();
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <ul
      ref={listRef}
      aria-label="Commit"
      className={styles.log}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
    >
      {items.slice(0, visibleCount).map(({ commit, row }) => (
        <CommitRow
          key={commit.hash}
          commit={commit}
          row={row}
          laneCount={graph.laneCount}
          commentCount={commentCounts[commit.hash] || 0}
          isSelected={commit.hash === selectedHash}
          onSelect={onSelect}
        />
      ))}
      {items.length === 0 && (
        <li className={styles.hint}>
          {filter.trim()
            ? 'Nessun commit trovato. Prova con un’altra parola o con le prime cifre del commit.'
            : 'Questo repository non ha ancora commit.'}
        </li>
      )}
      {isTruncated && visibleCount >= items.length && (
        <li className={styles.hint}>Sono mostrati solo i {commits.length} commit più recenti.</li>
      )}
    </ul>
  );
});

CommitList.propTypes = {
  log: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  filter: PropTypes.string.isRequired,
  selectedHash: PropTypes.string,
  onSelect: PropTypes.func.isRequired,
};

CommitList.defaultProps = {
  selectedHash: undefined,
};

export default CommitList;
