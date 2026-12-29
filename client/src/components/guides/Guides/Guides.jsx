import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Icon, Loader } from 'semantic-ui-react';

import InlineForm from './InlineForm';
import Page from './Page';
import Sidebar from './Sidebar';
import Trash from './Trash';
import useGuides from './useGuides';

import styles from './Guides.module.scss';

const Guides = React.memo(({ pageId }) => {
  const guides = useGuides(pageId);
  const [filter, setFilter] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [isTrashOpen, setIsTrashOpen] = useState(false);

  const { space, pages, page, error } = guides;
  const spaceId = space && space.id;

  useEffect(() => {
    setIsTrashOpen(false);
  }, [pageId, spaceId]);

  let contentNode;
  if (isTrashOpen) {
    contentNode = <Trash guides={guides} onClose={() => setIsTrashOpen(false)} />;
  } else if (guides.isLoading || (pageId && !page && !guides.isPageMissing)) {
    contentNode = !error && <Loader active inline="centered" className={styles.loader} />;
  } else if (page) {
    contentNode = (
      <Page
        key={page.id}
        guides={guides}
        onLabelSelect={(label) => {
          setFilter(label);
          setIsSidebarOpen(true);
        }}
      />
    );
  } else {
    contentNode = (
      <div className={styles.empty}>
        {guides.isPageMissing && (
          <>
            <h1>Questa pagina non esiste più</h1>
            <p>Se è stata eliminata da meno di 30 giorni, la trovi nel cestino.</p>
          </>
        )}
        {!guides.isPageMissing && !space && (
          <>
            <h1>Come funziona tutto, in un posto solo</h1>
            <p>
              Le guide stanno in spazi, uno per argomento o progetto. Tutti gli utenti le leggono e
              le modificano.
            </p>
            <InlineForm
              label="Nome del primo spazio"
              placeholder="Nome del primo spazio"
              submitLabel="Crea lo spazio"
              onSubmit={guides.createSpace}
            />
          </>
        )}
        {!guides.isPageMissing && space && (
          <>
            <h1>{space.name}</h1>
            <p>
              {pages.length > 0
                ? 'Scegli una pagina dall’elenco.'
                : 'Scrivi la prima pagina di questo spazio.'}
            </p>
            <InlineForm
              label="Titolo della nuova pagina"
              placeholder="Titolo della nuova pagina"
              submitLabel="Crea la pagina"
              onSubmit={(title) => guides.createPage(title)}
            />
            <button
              type="button"
              className={styles.linkButton}
              onClick={() => {
                if (
                  // eslint-disable-next-line no-alert
                  window.confirm(
                    `Spostare nel cestino lo spazio «${space.name}» con le sue pagine (${pages.length})? Si recupera per 30 giorni.`,
                  )
                ) {
                  guides.removeSpace();
                }
              }}
            >
              Elimina questo spazio
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        aria-expanded={isSidebarOpen}
        className={styles.sidebarToggle}
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
      >
        <Icon name="list" />
        Pagine
      </button>
      <Sidebar
        guides={guides}
        pageId={pageId}
        filter={filter}
        isOpen={isSidebarOpen}
        isTrashOpen={isTrashOpen}
        onFilterChange={setFilter}
        onNavigate={() => {
          setIsSidebarOpen(false);
          setIsTrashOpen(false);
        }}
        onTrashOpen={() => {
          setIsSidebarOpen(false);
          setIsTrashOpen(true);
        }}
      />
      {contentNode}
      {error && (
        <div role="alert" className={styles.error}>
          {error}
          <button type="button" aria-label="Chiudi" onClick={guides.clearError}>
            <Icon fitted name="close" />
          </button>
        </div>
      )}
    </div>
  );
});

Guides.propTypes = {
  pageId: PropTypes.string,
};

Guides.defaultProps = {
  pageId: undefined,
};

export default Guides;
