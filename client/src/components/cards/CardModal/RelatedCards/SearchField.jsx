import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { useEscapeInterceptor } from '../../../../hooks';
import CardPlace from './CardPlace';

import styles from './RelatedCards.module.scss';

const MIN_LENGTH = 2;
const DELAY = 300;

const SearchField = React.memo(({ onSearch, onSelect, onClose }) => {
  const [value, setValue] = useState('');
  const [results, setResults] = useState(null);
  const [isFailed, setIsFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inputRef = useRef(null);

  const [activateEscapeInterceptor, deactivateEscapeInterceptor] = useEscapeInterceptor(onClose);

  const search = value.trim();

  useEffect(() => {
    inputRef.current.focus();
    activateEscapeInterceptor();

    return deactivateEscapeInterceptor;
  }, [activateEscapeInterceptor, deactivateEscapeInterceptor]);

  useEffect(() => {
    setResults(null);
    setIsFailed(false);

    if (search.length < MIN_LENGTH) {
      return undefined;
    }

    let isActive = true;

    const timeout = setTimeout(() => {
      onSearch(search).then(
        (items) => isActive && setResults(items),
        () => isActive && setIsFailed(true),
      );
    }, DELAY);

    return () => {
      isActive = false;
      clearTimeout(timeout);
    };
  }, [search, onSearch]);

  const handleSelect = async (id) => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    const isAdded = await onSelect(id);
    setIsSubmitting(false);

    if (isAdded) {
      setValue('');
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && event.target === inputRef.current) {
      event.preventDefault();

      if (results && results.length === 1) {
        handleSelect(results[0].id);
      }
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={styles.search} onKeyDown={handleKeyDown}>
      <div className={styles.searchRow}>
        <input
          ref={inputRef}
          type="text"
          aria-label="Cerca una card da correlare"
          className={styles.input}
          maxLength={1000}
          placeholder="Titolo o link della card"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <button type="button" className={styles.closeButton} onClick={onClose}>
          Chiudi
        </button>
      </div>
      <div role="status">
        {isFailed && <p className={styles.message}>Ricerca non riuscita. Riprova.</p>}
        {results && results.length === 0 && (
          <p className={styles.message}>
            Nessuna card trovata fra quelle che puoi vedere e non sono già correlate.
          </p>
        )}
      </div>
      {results && results.length > 0 && (
        <ul className={styles.results}>
          {results.map((card) => (
            <li key={card.id}>
              <button
                type="button"
                className={styles.result}
                disabled={isSubmitting}
                onClick={() => handleSelect(card.id)}
              >
                <span className={styles.name}>{card.name}</span>
                <CardPlace card={card} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

SearchField.propTypes = {
  onSearch: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default SearchField;
