// Text search over "Guide" and "Document": results by section on the left, preview on the right.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router';

import Paths from '../../../constants/Paths';
import useSearch from './useSearch';

import styles from './SearchPalette.module.scss';

const TYPE_LABELS = { guide: 'Guide', document: 'Document' };

const NODE_TYPE_LABELS = {
  folder: 'Cartella',
  image: 'Immagine',
  pdf: 'PDF: si cerca solo nel nome',
  html: 'Pagina HTML: si cerca solo nel nome',
};

const renderParts = (parts) =>
  parts.map(({ text, isMatch }, index) =>
    // eslint-disable-next-line react/no-array-index-key
    isMatch ? <mark key={index}>{text}</mark> : <span key={index}>{text}</span>,
  );

const buildOptions = (items) =>
  items.flatMap((item) =>
    (item.sections.length > 0 ? item.sections : [null]).map((section, index) => ({
      item,
      section,
      isFirst: index === 0,
    })),
  );

const SearchPalette = React.memo(({ onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { status, items, total } = useSearch(query);

  const dialogRef = useRef(null);
  const listRef = useRef(null);
  const previewRef = useRef(null);

  const options = useMemo(() => buildOptions(items), [items]);
  const selected = options[selectedIndex];

  useEffect(() => {
    const { current: dialog } = dialogRef;
    const handleKeyDown = (event) => event.key === 'Escape' && event.stopPropagation();

    dialog.showModal();
    window.addEventListener('keydown', handleKeyDown, true);

    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
  }, [items]);

  useEffect(() => {
    const option = listRef.current.querySelector('[aria-selected="true"]');
    const mark = previewRef.current.querySelector('mark');

    if (option) {
      option.scrollIntoView({ block: 'nearest' });
    }

    previewRef.current.scrollTop = 0;
    if (mark) {
      mark.scrollIntoView({ block: 'nearest' });
    }
  }, [selected]);

  const open = ({ item, section }) => {
    const heading = section &&
      section.title && { title: section.title, occurrence: section.occurrence };

    onClose();
    navigate(
      item.type === 'guide'
        ? Paths.GUIDE_PAGES.replace(':id', item.id)
        : `${Paths.DOCUMENTS}?node=${item.id}`,
      { state: { heading } },
    );
  };

  const handleKeyDown = (event) => {
    if (event.nativeEvent.isComposing || options.length === 0) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setSelectedIndex((selectedIndex + step + options.length) % options.length);
    } else if (event.key === 'Enter' && status === 'ready') {
      event.preventDefault();
      open(selected);
    }
  };

  let message = '';
  if (status === 'idle') {
    message = 'Scrivi almeno due lettere.';
  } else if (status === 'error') {
    message = 'Ricerca non riuscita. Modifica il testo per riprovare.';
  } else if (status === 'loading' && items.length === 0) {
    message = 'Ricerca in corso…';
  } else if (status === 'ready' && items.length === 0) {
    message = 'Nessun testo contiene tutte queste parole. Prova con una parola sola.';
  } else if (total > items.length) {
    message = `${items.length} testi più pertinenti su ${total}`;
  } else {
    message = total === 1 ? '1 testo trovato' : `${total} testi trovati`;
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Cerca nei testi"
      className={styles.dialog}
      onClose={onClose}
      onMouseDown={(event) => event.target === dialogRef.current && onClose()}
    >
      <div className={styles.wrapper}>
        <div className={styles.head}>
          <input
            autoFocus // eslint-disable-line jsx-a11y/no-autofocus
            type="text"
            role="combobox"
            aria-label="Cerca in Guide e Document"
            aria-expanded={options.length > 0}
            aria-controls="search-palette-list"
            aria-activedescendant={selected ? `search-palette-${selectedIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            placeholder="Cerca in Guide e Document"
            className={styles.input}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button type="button" className={styles.close} onClick={onClose}>
            Chiudi
          </button>
        </div>
        <div className={styles.body}>
          <div
            ref={listRef}
            id="search-palette-list"
            role="listbox"
            aria-label="Risultati"
            aria-busy={status === 'loading'}
            className={styles.list}
          >
            {options.map(({ item, section, isFirst }, index) => (
              <React.Fragment
                key={`${item.type}-${item.id}-${section ? section.title : ''}-${index}`}
              >
                {isFirst && (
                  <div role="presentation" className={styles.group}>
                    <span className={styles.type}>{TYPE_LABELS[item.type]}</span> {item.title}
                  </div>
                )}
                {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus */}
                <div
                  id={`search-palette-${index}`}
                  role="option"
                  aria-selected={index === selectedIndex}
                  className={styles.option}
                  onMouseMove={() => index !== selectedIndex && setSelectedIndex(index)}
                  onClick={() => open(options[index])}
                >
                  <strong>
                    {section && section.title
                      ? renderParts(section.titleParts)
                      : (!section && NODE_TYPE_LABELS[item.nodeType]) || 'Inizio del testo'}
                  </strong>
                  {section && <div className={styles.excerpt}>{renderParts(section.excerpt)}</div>}
                </div>
              </React.Fragment>
            ))}
          </div>
          <div ref={previewRef} className={styles.preview}>
            {selected && (
              <>
                <div className={styles.path}>
                  {[
                    TYPE_LABELS[selected.item.type],
                    ...selected.item.path,
                    selected.item.title,
                  ].join(' / ')}
                </div>
                <h2 className={styles.title}>
                  {selected.section && selected.section.title
                    ? renderParts(selected.section.titleParts)
                    : selected.item.title}
                </h2>
                {selected.section && (
                  <div className={styles.text}>{renderParts(selected.section.preview)}</div>
                )}
              </>
            )}
          </div>
        </div>
        <div className={styles.foot}>
          <span role="status">{message}</span>
          <span className={styles.keys}>
            <kbd>↑</kbd> <kbd>↓</kbd> scegli · <kbd>Invio</kbd> apri nel punto trovato ·{' '}
            <kbd>Esc</kbd> chiudi
          </span>
        </div>
      </div>
    </dialog>
  );
});

SearchPalette.propTypes = {
  onClose: PropTypes.func.isRequired,
};

export default SearchPalette;
