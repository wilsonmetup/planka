import React, { useRef } from 'react';
import PropTypes from 'prop-types';

import styles from './Documents.module.scss';

const NameInput = React.memo(({ defaultValue, placeholder, onSubmit, onCancel }) => {
  const doneRef = useRef(false);

  const finish = (value) => {
    if (doneRef.current) {
      return;
    }

    doneRef.current = true;
    const name = value.trim();

    if (name) {
      onSubmit(name);
    } else {
      onCancel();
    }
  };

  return (
    <input
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
      className={styles.nameInput}
      defaultValue={defaultValue}
      placeholder={placeholder}
      aria-label={placeholder || 'Nome'}
      onFocus={(event) => {
        const dotIndex = event.target.value.lastIndexOf('.');
        event.target.setSelectionRange(0, dotIndex > 0 ? dotIndex : event.target.value.length);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          finish(event.target.value);
        } else if (event.key === 'Escape') {
          doneRef.current = true;
          onCancel();
        }
      }}
      onBlur={(event) => finish(event.target.value)}
    />
  );
});

NameInput.propTypes = {
  defaultValue: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

NameInput.defaultProps = {
  placeholder: undefined,
};

export default NameInput;
