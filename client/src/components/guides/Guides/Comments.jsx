import React from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { Icon } from 'semantic-ui-react';

import selectors from '../../../selectors';
import { UserRoles } from '../../../constants/Enums';
import Author, { formatDate, getAuthorName } from './Author';
import InlineForm from './InlineForm';

import styles from './Guides.module.scss';

const Comments = React.memo(({ comments, users, onCreate, onDelete }) => {
  const currentUser = useSelector(selectors.selectCurrentUser);

  return (
    <section className={styles.comments} aria-label="Commenti">
      <h2 className={styles.commentsTitle}>Commenti</h2>
      <ul className={styles.commentList}>
        {comments.map((comment) => {
          const user = users.find(({ id }) => id === comment.userId);

          return (
            <li key={comment.id} className={styles.comment}>
              <Author user={user} />
              <div className={styles.commentBody}>
                <strong>{getAuthorName(user)}</strong>{' '}
                <span className={styles.muted}>{formatDate(comment.createdAt)}</span>
                <p>{comment.text}</p>
              </div>
              {(comment.userId === currentUser.id || currentUser.role === UserRoles.ADMIN) && (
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
            </li>
          );
        })}
      </ul>
      <InlineForm
        label="Scrivi un commento"
        placeholder="Scrivi un commento"
        submitLabel="Commenta"
        onSubmit={onCreate}
      />
    </section>
  );
});

Comments.propTypes = {
  /* eslint-disable react/forbid-prop-types */
  comments: PropTypes.array.isRequired,
  users: PropTypes.array.isRequired,
  /* eslint-enable react/forbid-prop-types */
  onCreate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

export default Comments;
