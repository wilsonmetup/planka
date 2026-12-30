import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Icon, Loader } from 'semantic-ui-react';

import Comments from './Comments';
import SplitDiff from '../../common/SplitDiff';
import { formatDate } from './format';

import styles from './Git.module.scss';

const Changes = React.memo(({ additions, deletions }) => (
  <span className={styles.changes}>
    <span className={styles.additions}>+{additions}</span>{' '}
    <span className={styles.deletions}>−{deletions}</span>
  </span>
));

Changes.propTypes = {
  additions: PropTypes.number.isRequired,
  deletions: PropTypes.number.isRequired,
};

const CommitDetail = React.memo(
  ({
    commit,
    defaultDraft,
    onDraftChange,
    onPatchLoad,
    onCommentCreate,
    onCommentDelete,
    onClose,
  }) => {
    const { files } = commit;
    const [path, setPath] = useState(files.length > 0 ? files[0].path : null);
    const [patch, setPatch] = useState(null);
    const [attempt, setAttempt] = useState(0);

    const file = files.find((item) => item.path === path);

    useEffect(() => {
      let isCurrent = true;
      setPatch(null);

      if (path) {
        onPatchLoad(path).then(
          (result) => isCurrent && setPatch(result),
          () => isCurrent && setPatch({ isFailed: true }),
        );
      }

      return () => {
        isCurrent = false;
      };
    }, [path, attempt, onPatchLoad]);

    return (
      <div className={styles.detail}>
        <nav className={styles.files} aria-label="File cambiati">
          {files.map((item) => {
            const slash = item.path.lastIndexOf('/');

            return (
              <button
                key={item.path}
                type="button"
                aria-current={item.path === path}
                title={item.path}
                className={classNames(styles.file, item.path === path && styles.fileSelected)}
                onClick={() => setPath(item.path)}
              >
                {item.path.slice(slash + 1)}
                <span className={styles.fileInfo}>
                  {item.path.slice(0, Math.max(slash, 0))}{' '}
                  {item.isBinary ? (
                    'file binario'
                  ) : (
                    <Changes additions={item.additions} deletions={item.deletions} />
                  )}
                </span>
              </button>
            );
          })}
          {files.length === 0 && <p className={styles.muted}>Nessun file cambiato.</p>}
        </nav>
        <section className={styles.main} aria-label="Modifiche">
          <header className={styles.message}>
            <button
              type="button"
              aria-label="Chiudi il commit"
              title="Chiudi il commit"
              className={styles.iconButton}
              onClick={onClose}
            >
              <Icon fitted name="close" />
            </button>
            <h1>{commit.subject}</h1>
            <p className={styles.muted}>
              {commit.authorName}, {formatDate(commit.authoredAt)} ·{' '}
              <span className={styles.hash}>{commit.hash}</span> ·{' '}
              {files.length === 1 ? '1 file' : `${files.length} file`}{' '}
              <Changes
                additions={files.reduce((sum, item) => sum + item.additions, 0)}
                deletions={files.reduce((sum, item) => sum + item.deletions, 0)}
              />
            </p>
            {commit.body && <p className={styles.messageBody}>{commit.body}</p>}
            {commit.parents.length > 1 && (
              <p className={styles.muted}>
                Unione di rami: sono mostrate le modifiche rispetto al primo ramo.
              </p>
            )}
          </header>
          {file && (
            <>
              <h2 className={styles.filePath}>
                {file.oldPath ? `${file.oldPath} → ${file.path}` : file.path}
              </h2>
              {!patch && <Loader active inline="centered" className={styles.loader} />}
              {patch && patch.isFailed && (
                <p role="alert" className={styles.hint}>
                  Modifiche non caricate.{' '}
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => setAttempt(attempt + 1)}
                  >
                    Riprova
                  </button>
                </p>
              )}
              {patch && !patch.isFailed && (
                <>
                  <SplitDiff
                    patch={patch.patch}
                    emptyMessage={
                      file.isBinary
                        ? 'File binario: le modifiche non si possono mostrare.'
                        : 'Il contenuto del file non cambia: è nuovo e vuoto, spostato o con permessi diversi.'
                    }
                  />
                  {patch.isTruncated && (
                    <p className={styles.hint}>
                      Il file è molto lungo: è mostrata solo la prima parte.
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </section>
        <Comments
          comments={commit.comments}
          users={commit.users}
          defaultDraft={defaultDraft}
          onDraftChange={onDraftChange}
          onCreate={onCommentCreate}
          onDelete={onCommentDelete}
        />
      </div>
    );
  },
);

CommitDetail.propTypes = {
  commit: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  defaultDraft: PropTypes.string.isRequired,
  onDraftChange: PropTypes.func.isRequired,
  onPatchLoad: PropTypes.func.isRequired,
  onCommentCreate: PropTypes.func.isRequired,
  onCommentDelete: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default CommitDetail;
