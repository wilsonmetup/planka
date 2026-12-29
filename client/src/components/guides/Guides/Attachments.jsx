// Files attached to the open page; the server checks type and size again.

import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Icon } from 'semantic-ui-react';

import styles from './Guides.module.scss';

const MAX_SIZE = 2 * 1024 * 1024;
const NAME_REGEX = /\.(pdf|txt|png|jpe?g)$/i;

const formatSize = (size) =>
  size < 1024 * 1024
    ? `${Math.ceil(size / 1024)} KB`
    : `${(size / 1024 / 1024).toLocaleString('it-IT', { maximumFractionDigits: 1 })} MB`;

const getProblem = ({ name, size }) => {
  if (!NAME_REGEX.test(name)) {
    return `«${name}» non è un file PDF, TXT, PNG o JPG.`;
  }

  return size > MAX_SIZE ? `«${name}» supera i 2 MB.` : null;
};

const Attachments = React.memo(({ attachments, onAdd, onRemove }) => {
  const [problems, setProblems] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef(null);

  const handleChange = async (event) => {
    const files = [...event.target.files];
    event.target.value = ''; // eslint-disable-line no-param-reassign

    setProblems(files.map(getProblem).filter(Boolean));
    setIsUploading(true);

    // One at a time, stopping at the first failure so that its message stays on screen.
    await files
      .filter((file) => !getProblem(file))
      .reduce(
        (previous, file) => previous.then((result) => (result === null ? null : onAdd(file))),
        Promise.resolve(),
      );

    setIsUploading(false);
  };

  const handleRemove = ({ id, name }) => {
    // eslint-disable-next-line no-alert
    if (window.confirm(`Eliminare l'allegato «${name}»? Non si può annullare.`)) {
      onRemove(id);
    }
  };

  return (
    <section>
      <h2 className={styles.asideTitle}>Allegati</h2>
      <ul className={styles.cards}>
        {attachments.map((attachment) => (
          <li key={attachment.id} className={styles.card}>
            <a
              href={attachment.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.cardLink}
            >
              {attachment.name}
              <span className={styles.muted}>{formatSize(attachment.size)}</span>
            </a>
            <a
              href={attachment.url}
              download={attachment.name}
              aria-label={`Scarica ${attachment.name}`}
              title="Scarica"
              className={styles.iconButton}
            >
              <Icon fitted name="download" />
            </a>
            <button
              type="button"
              aria-label={`Elimina ${attachment.name}`}
              title="Elimina"
              className={styles.iconButton}
              onClick={() => handleRemove(attachment)}
            >
              <Icon fitted name="close" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={styles.button}
        disabled={isUploading}
        onClick={() => inputRef.current.click()}
      >
        {isUploading ? 'Caricamento…' : 'Allega file'}
      </button>
      <input
        ref={inputRef}
        hidden
        multiple
        type="file"
        aria-label="File da allegare"
        accept=".pdf,.txt,.png,.jpg,.jpeg"
        onChange={handleChange}
      />
      <p className={styles.muted}>PDF, TXT, PNG o JPG, al massimo 2 MB.</p>
      {problems.map((problem) => (
        <p key={problem} role="alert" className={styles.fieldError}>
          {problem}
        </p>
      ))}
    </section>
  );
});

Attachments.propTypes = {
  attachments: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  onAdd: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};

export default Attachments;
