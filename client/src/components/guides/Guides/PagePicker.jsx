// Choice of a page by title, to put a link to it in the text.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import { getAncestors } from './tree';
import { buildPagePath } from './useGuides';

import styles from './Guides.module.scss';

const MARKUP_REGEX = /[\\`*_[\]<>~^=+#:{}|$@]/g;

export const buildPageLink = (page, text) =>
  `[${(text || page.title).replace(MARKUP_REGEX, '\\$&')}](${buildPagePath(page.id)})`;

const PagePicker = React.memo(({ data, pageId, onSelect, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef(null);

  const items = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);

    return data.pages
      .filter(
        ({ id, title }) =>
          id !== pageId && words.every((word) => title.toLowerCase().includes(word)),
      )
      .map((page) => ({
        page,
        path: [data.spaces.find(({ id }) => id === page.spaceId), ...getAncestors(data.pages, page)]
          .map((item) => item && (item.name || item.title))
          .filter(Boolean)
          .join(' / '),
      }));
  }, [data, pageId, query]);

  const index = Math.min(selectedIndex, items.length - 1);

  useEffect(() => {
    const option = listRef.current.children[index];

    if (option) {
      option.scrollIntoView({ block: 'nearest' });
    }
  }, [index]);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    } else if (items.length === 0) {
      if (event.key === 'Enter') {
        event.preventDefault();
      }
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setSelectedIndex((index + step + items.length) % items.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      onSelect(items[index].page);
    }
  };

  return (
    <div className={styles.picker}>
      <input
        autoFocus // eslint-disable-line jsx-a11y/no-autofocus
        type="text"
        role="combobox"
        aria-label="Titolo della pagina da collegare"
        aria-expanded={items.length > 0}
        aria-controls="guide-picker-list"
        aria-activedescendant={items.length > 0 ? `guide-picker-${index}` : undefined}
        autoComplete="off"
        className={styles.input}
        placeholder="Titolo della pagina da collegare"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setSelectedIndex(0);
        }}
        onKeyDown={handleKeyDown}
      />
      <div ref={listRef} id="guide-picker-list" role="listbox" className={styles.pickerList}>
        {items.map(({ page, path }, itemIndex) => (
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
          <div
            key={page.id}
            id={`guide-picker-${itemIndex}`}
            role="option"
            aria-selected={itemIndex === index}
            className={classNames(
              styles.pickerOption,
              itemIndex === index && styles.pickerOptionActive,
            )}
            onClick={() => onSelect(page)}
          >
            {page.title}
            <span className={styles.muted}>{path}</span>
          </div>
        ))}
      </div>
      {items.length === 0 && (
        <p role="status" className={styles.muted}>
          Nessun&apos;altra pagina con questo titolo.
        </p>
      )}
    </div>
  );
});

PagePicker.propTypes = {
  data: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  pageId: PropTypes.string.isRequired,
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default PagePicker;
