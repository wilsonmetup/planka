import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { Icon, Loader } from 'semantic-ui-react';

import selectors from '../../../selectors';
import { UserRoles } from '../../../constants/Enums';
import AddRepository from './AddRepository';
import CommitDetail from './CommitDetail';
import CommitList from './CommitList';
import useGit from './useGit';

import styles from './Git.module.scss';

const Git = React.memo(({ repositoryId, hash }) => {
  const git = useGit(repositoryId, hash);
  const currentUser = useSelector(selectors.selectCurrentUser);
  const isAdmin = !!currentUser && currentUser.role === UserRoles.ADMIN;

  const [filter, setFilter] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const draftsRef = useRef({});

  const { repository, repositories, log, commit, error } = git;

  const handleAdd = async (path) => {
    const result = await git.addRepository(path);

    if (result) {
      setIsAdding(false);
    }

    return result;
  };

  const errorNode = error && (
    <div role="alert" className={styles.error}>
      <span>{error}</span>
      <button type="button" className={styles.button} onClick={git.clearError}>
        Chiudi
      </button>
    </div>
  );

  if (git.isLoading) {
    return (
      <div className={styles.wrapper}>
        {errorNode || <Loader active inline="centered" className={styles.loader} />}
      </div>
    );
  }

  if (repositories.length === 0 || isAdding) {
    return (
      <div className={styles.wrapper}>
        {errorNode}
        <AddRepository
          isAdmin={isAdmin}
          onSubmit={handleAdd}
          onCancel={
            repositories.length > 0
              ? () => {
                  git.clearError();
                  setIsAdding(false);
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className={classNames(styles.wrapper, hash && styles.wrapperWithCommit)}>
      <div className={styles.toolbar}>
        <select
          aria-label="Repository"
          title={repository ? repository.path : undefined}
          className={styles.select}
          value={repository ? repository.id : ''}
          onChange={(event) => git.chooseRepository(event.target.value)}
        >
          {!repository && <option value="">Scegli un repository</option>}
          {repositories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Cerca nei commit"
          placeholder="Cerca per testo, autore, ramo o commit"
          className={styles.search}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <button type="button" className={styles.button} onClick={git.refresh}>
          Aggiorna
        </button>
        {isAdmin && (
          <>
            <button type="button" className={styles.button} onClick={() => setIsAdding(true)}>
              Aggiungi repository
            </button>
            {repository && (
              <button
                type="button"
                aria-label="Togli il repository"
                title="Togli il repository da Planka"
                className={styles.iconButton}
                onClick={() => {
                  if (
                    // eslint-disable-next-line no-alert
                    window.confirm(
                      `Togliere «${repository.name}» da Planka? Si eliminano anche i commenti ai suoi commit. Il repository sul server non viene toccato.`,
                    )
                  ) {
                    git.removeRepository();
                  }
                }}
              >
                <Icon fitted name="trash alternate outline" />
              </button>
            )}
          </>
        )}
      </div>
      {errorNode}
      {log && (
        <CommitList
          key={log.repositoryId}
          log={log}
          filter={filter}
          selectedHash={hash}
          onSelect={git.selectCommit}
        />
      )}
      {!log && !error && repository && (
        <Loader active inline="centered" className={styles.loader} />
      )}
      {hash && commit && (
        <CommitDetail
          key={`${commit.repositoryId}:${commit.hash}`}
          commit={commit}
          defaultDraft={draftsRef.current[commit.hash] || ''}
          onDraftChange={(text) => {
            draftsRef.current[commit.hash] = text;
          }}
          onPatchLoad={git.loadPatch}
          onCommentCreate={git.addComment}
          onCommentDelete={git.removeComment}
          onClose={git.closeCommit}
        />
      )}
      {hash && !commit && !error && <Loader active inline="centered" className={styles.loader} />}
    </div>
  );
});

Git.propTypes = {
  repositoryId: PropTypes.string,
  hash: PropTypes.string,
};

Git.defaultProps = {
  repositoryId: undefined,
  hash: undefined,
};

export default Git;
