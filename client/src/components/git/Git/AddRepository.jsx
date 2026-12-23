import React, { useState } from 'react';
import PropTypes from 'prop-types';

import styles from './Git.module.scss';

const AddRepository = React.memo(({ isAdmin, onSubmit, onCancel }) => {
  const [path, setPath] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAdmin) {
    return (
      <div className={styles.empty}>
        <h1>Nessun repository</h1>
        <p>Un amministratore di Planka deve aggiungere il primo.</p>
      </div>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    if (!(await onSubmit(path))) {
      setIsSubmitting(false);
    }
  };

  return (
    <form className={styles.empty} onSubmit={handleSubmit}>
      <h1>Aggiungi un repository</h1>
      <p>
        Scrivi il percorso della cartella sul server. Planka legge i commit e non modifica nulla.
      </p>
      <div className={styles.addRow}>
        <label htmlFor="git-path">
          Percorso sul server
          <input
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            id="git-path"
            className={styles.search}
            maxLength={1024}
            placeholder="/home/deploy/editorial-platform"
            value={path}
            onChange={(event) => setPath(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className={styles.buttonPrimary}
          disabled={!path.trim() || isSubmitting}
        >
          Aggiungi
        </button>
        {onCancel && (
          <button type="button" className={styles.button} onClick={onCancel}>
            Annulla
          </button>
        )}
      </div>
    </form>
  );
});

AddRepository.propTypes = {
  isAdmin: PropTypes.bool.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func,
};

AddRepository.defaultProps = {
  onCancel: undefined,
};

export default AddRepository;
