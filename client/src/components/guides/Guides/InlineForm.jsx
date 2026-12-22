import React, { useState } from 'react';
import PropTypes from 'prop-types';

import styles from './Guides.module.scss';

const InlineForm = React.memo(
  ({ label, placeholder, submitLabel, defaultValue, autoFocus, onSubmit, onCancel }) => {
    const [value, setValue] = useState(defaultValue);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (event) => {
      event.preventDefault();

      if (!value.trim() || isSubmitting) {
        return;
      }

      setIsSubmitting(true);
      const result = await onSubmit(value.trim());
      setIsSubmitting(false);

      if (result !== null) {
        setValue('');
      }
    };

    return (
      <form className={styles.inlineForm} onSubmit={handleSubmit}>
        <input
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={autoFocus}
          aria-label={label}
          className={styles.input}
          maxLength={1000}
          placeholder={placeholder}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && onCancel && onCancel()}
        />
        <button type="submit" className={styles.button} disabled={!value.trim() || isSubmitting}>
          {submitLabel}
        </button>
      </form>
    );
  },
);

InlineForm.propTypes = {
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  submitLabel: PropTypes.string.isRequired,
  defaultValue: PropTypes.string,
  autoFocus: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func,
};

InlineForm.defaultProps = {
  placeholder: undefined,
  defaultValue: '',
  autoFocus: false,
  onCancel: undefined,
};

export default InlineForm;
