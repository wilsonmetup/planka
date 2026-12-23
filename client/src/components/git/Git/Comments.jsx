import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { Icon } from 'semantic-ui-react';
import { ThemeProvider } from '@gravity-ui/uikit';

import selectors from '../../../selectors';
import { UserRoles } from '../../../constants/Enums';
import { useTheme } from '../../../utils/theme';
import Markdown from '../../common/Markdown';
import Author, { getAuthorName } from '../../guides/Guides/Author';
import { formatDate } from './format';

import styles from './Git.module.scss';

const Comments = React.memo(
  ({ comments, users, defaultDraft, onDraftChange, onCreate, onDelete }) => {
    const currentUser = useSelector(selectors.selectCurrentUser);
    const theme = useTheme();
    const [text, setText] = useState(defaultDraft);
    const [isPreview, setIsPreview] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (value) => {
      setText(value);
      onDraftChange(value);
    };

    const handleSubmit = async (event) => {
      event.preventDefault();

      if (!text.trim() || isSubmitting) {
        return;
      }

      setIsSubmitting(true);

      if (await onCreate(text)) {
        handleChange('');
        setIsPreview(false);
      }

      setIsSubmitting(false);
    };

    return (
      <aside className={styles.comments} aria-label="Commenti">
        <ThemeProvider theme={theme}>
          <h2>Commenti</h2>
          {comments.length === 0 && (
            <p className={styles.muted}>Nessun commento su questo commit.</p>
          )}
          <ul className={styles.commentList}>
            {comments.map((comment) => {
              const user = users.find(({ id }) => id === comment.userId);

              return (
                <li key={comment.id} className={styles.comment}>
                  <div className={styles.commentHeader}>
                    <Author user={user} />
                    <span className={styles.commentAuthor}>
                      <strong>{getAuthorName(user)}</strong>
                      <span className={styles.muted}>{formatDate(comment.createdAt)}</span>
                    </span>
                    {(comment.userId === currentUser.id ||
                      currentUser.role === UserRoles.ADMIN) && (
                      <button
                        type="button"
                        aria-label="Elimina il commento"
                        title="Elimina il commento"
                        className={styles.iconButton}
                        onClick={() => {
                          // eslint-disable-next-line no-alert
                          if (window.confirm('Eliminare il commento?')) {
                            onDelete(comment.id);
                          }
                        }}
                      >
                        <Icon fitted name="trash alternate outline" />
                      </button>
                    )}
                  </div>
                  <div className={styles.markdown}>
                    <Markdown>{comment.text}</Markdown>
                  </div>
                </li>
              );
            })}
          </ul>
          <form className={styles.commentForm} onSubmit={handleSubmit}>
            <div className={styles.tabs}>
              <button type="button" aria-pressed={!isPreview} onClick={() => setIsPreview(false)}>
                Scrivi
              </button>
              <button type="button" aria-pressed={isPreview} onClick={() => setIsPreview(true)}>
                Anteprima
              </button>
            </div>
            {isPreview ? (
              <div className={styles.preview}>
                {text.trim() ? (
                  <div className={styles.markdown}>
                    <Markdown>{text}</Markdown>
                  </div>
                ) : (
                  <p className={styles.muted}>Niente da mostrare.</p>
                )}
              </div>
            ) : (
              <textarea
                aria-label="Commento in Markdown"
                placeholder="Scrivi in Markdown: **grassetto**, - elenco, `codice`"
                maxLength={20000}
                value={text}
                onChange={(event) => handleChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                    handleSubmit(event);
                  }
                }}
              />
            )}
            <div className={styles.commentActions}>
              <button
                type="submit"
                className={styles.buttonPrimary}
                disabled={!text.trim() || isSubmitting}
              >
                Commenta
              </button>
            </div>
          </form>
        </ThemeProvider>
      </aside>
    );
  },
);

Comments.propTypes = {
  /* eslint-disable react/forbid-prop-types */
  comments: PropTypes.array.isRequired,
  users: PropTypes.array.isRequired,
  /* eslint-enable react/forbid-prop-types */
  defaultDraft: PropTypes.string.isRequired,
  onDraftChange: PropTypes.func.isRequired,
  onCreate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

export default Comments;
