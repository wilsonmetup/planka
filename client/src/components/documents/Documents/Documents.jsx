import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { useLocation } from 'react-router';
import { Icon, Loader } from 'semantic-ui-react';

import revealHeading from '../../../utils/reveal-heading';
import useDocuments from './useDocuments';
import Tree, { DRAG_TYPE } from './Tree';
import Editor from './Editor';

import styles from './Documents.module.scss';

const VIEW_MODES = [
  { value: 'edit', label: 'Scrivi' },
  { value: 'split', label: 'Affiancato' },
  { value: 'preview', label: 'Anteprima' },
];

const STATUS_LABELS = {
  saved: 'Salvato',
  dirty: 'Modifiche non salvate',
  saving: 'Salvataggio…',
  error: 'Salvataggio non riuscito',
};

const VIEW_MODE_KEY = 'planka:documents:viewMode';
const HTML_FRAME_SANDBOX = 'allow-scripts allow-forms allow-modals allow-popups';

const Documents = React.memo(() => {
  const docs = useDocuments();
  const [creating, setCreating] = useState(null);
  const [isRootDropTarget, setIsRootDropTarget] = useState(false);
  const [viewMode, setViewMode] = useState(
    () => window.localStorage.getItem(VIEW_MODE_KEY) || 'split',
  );
  const fileInputRef = useRef(null);
  const workspaceRef = useRef(null);

  const location = useLocation();
  const linkedNodeId = new URLSearchParams(location.search).get('node');
  const { nodes, revealNode } = docs;
  const isReady = !!nodes;

  useEffect(() => {
    if (isReady && linkedNodeId) {
      revealNode(linkedNodeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, linkedNodeId, location.key]);

  const heading = location.state && location.state.heading;
  const isLinkedFileReady =
    !!linkedNodeId && docs.activeTabId === linkedNodeId && !!docs.files[linkedNodeId];
  const revealedKeyRef = useRef(null);

  useEffect(() => {
    if (!heading || !isLinkedFileReady || revealedKeyRef.current === location.key) {
      return undefined;
    }

    revealedKeyRef.current = location.key;
    setViewMode((prev) => (prev === 'edit' ? 'split' : prev));
    return revealHeading(() => workspaceRef.current, heading);
  }, [heading, isLinkedFileReady, location.key]);

  const handleViewModeChange = (value) => {
    setViewMode(value);
    window.localStorage.setItem(VIEW_MODE_KEY, value);
  };

  const startCreating = (type) => {
    if (docs.targetFolderId) {
      docs.toggleExpanded(docs.targetFolderId, true);
    }
    setCreating({ type, parentId: docs.targetFolderId });
  };

  const handleCreateSubmit = useCallback(
    (name) => {
      setCreating(null);
      docs.createNode(creating.type, name, creating.parentId);
    },
    [creating, docs],
  );

  const handleCreateCancel = useCallback(() => setCreating(null), []);

  const handleRootDrop = (event) => {
    event.preventDefault();
    setIsRootDropTarget(false);

    const movedId = event.dataTransfer.getData(DRAG_TYPE);

    if (movedId) {
      docs.updateNode(movedId, { parentId: null });
    } else if (event.dataTransfer.files.length > 0) {
      docs.uploadFiles([...event.dataTransfer.files], docs.targetFolderId);
    }
  };

  const activeNode = docs.nodesById[docs.activeTabId];
  const activeFile = activeNode && docs.files[activeNode.id];
  const targetFolder = docs.nodesById[docs.targetFolderId];

  if (!docs.nodes) {
    return (
      <div className={styles.wrapper}>
        <Loader active size="big" />
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <aside className={styles.sidebar} aria-label="Cartelle e file">
        <div className={styles.sidebarHead}>
          <h1 className={styles.sidebarTitle}>Document</h1>
          <button
            type="button"
            className={styles.iconButton}
            title="Nuova cartella"
            onClick={() => startCreating('folder')}
          >
            <Icon fitted name="folder" /> +
          </button>
          <button
            type="button"
            className={styles.iconButton}
            title="Nuovo file markdown"
            onClick={() => startCreating('markdown')}
          >
            .md +
          </button>
          <button
            type="button"
            className={styles.iconButton}
            title="Carica immagini, PDF, pagine HTML o file .md"
            onClick={() => fileInputRef.current.click()}
          >
            <Icon fitted name="upload" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/gif,image/webp,image/avif,application/pdf,.pdf,text/html,.html,.htm,.md,.markdown,.txt"
            className={styles.hiddenInput}
            onChange={(event) => {
              docs.uploadFiles([...event.target.files], docs.targetFolderId);
              event.target.value = ''; // eslint-disable-line no-param-reassign
            }}
          />
        </div>
        <div
          className={classNames(styles.tree, isRootDropTarget && styles.treeDropTarget)}
          onDragOver={(event) => {
            event.preventDefault();
            setIsRootDropTarget(true);
          }}
          onDragLeave={() => setIsRootDropTarget(false)}
          onDrop={handleRootDrop}
          onClick={(event) => event.target === event.currentTarget && docs.setSelectedId(null)}
          role="presentation"
        >
          <Tree
            docs={docs}
            creating={creating}
            onCreateSubmit={handleCreateSubmit}
            onCreateCancel={handleCreateCancel}
          />
          {docs.nodes.length === 0 && !creating && (
            <p className={styles.treeEmpty}>
              Nessun documento. Crea una cartella o un file .md, o trascina qui delle immagini.
            </p>
          )}
        </div>
        <div className={styles.dropHint}>
          Trascina immagini, PDF, HTML o file .md per caricarli in{' '}
          <strong>{targetFolder ? targetFolder.name : 'radice'}</strong>
        </div>
      </aside>
      <section ref={workspaceRef} className={styles.workspace} aria-label="Editor">
        <div className={styles.tabbar} role="tablist">
          {docs.tabIds.map((id) => {
            const node = docs.nodesById[id];
            const file = docs.files[id];
            const isDirty = file && file.content !== file.savedContent;

            return (
              <div
                key={id}
                role="tab"
                aria-selected={id === docs.activeTabId}
                className={classNames(styles.tab, id === docs.activeTabId && styles.tabActive)}
              >
                <button
                  type="button"
                  className={styles.tabLabel}
                  onClick={() => {
                    docs.setActiveTabId(id);
                    docs.setSelectedId(id);
                  }}
                >
                  {node.name}
                  {isDirty && <span className={styles.tabDirty}> ●</span>}
                </button>
                <button
                  type="button"
                  className={styles.tabClose}
                  aria-label={`Chiudi ${node.name}`}
                  onClick={() => docs.closeTab(id)}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
        {activeNode ? (
          <>
            <div className={styles.toolbar}>
              <span className={styles.breadcrumb}>
                {docs
                  .getPath(activeNode.id)
                  .map((node) => node.name)
                  .join(' / ')}
              </span>
              {activeNode.type === 'markdown' && (
                <div className={styles.segmented} role="group" aria-label="Vista">
                  {VIEW_MODES.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={viewMode === value}
                      onClick={() => handleViewModeChange(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {activeNode.type === 'markdown' ? (
              <Editor
                node={activeNode}
                file={activeFile}
                viewMode={viewMode}
                onChange={docs.changeContent}
                onSave={docs.saveFile}
                onUploadImages={docs.uploadFiles}
              />
            ) : activeNode.type === 'pdf' || activeNode.type === 'html' ? (
              <div className={styles.pdfView}>
                <iframe
                  src={activeNode.url}
                  title={activeNode.name}
                  className={styles.pdfFrame}
                  sandbox={activeNode.type === 'html' ? HTML_FRAME_SANDBOX : undefined}
                />
                <div className={styles.pdfBar}>
                  <code className={styles.imageSnippet}>
                    [{activeNode.name}]({activeNode.url})
                  </code>
                  <a href={activeNode.url} target="_blank" rel="noreferrer">
                    Apri in una nuova scheda
                  </a>
                </div>
              </div>
            ) : (
              <div className={styles.imageView}>
                <img src={activeNode.url} alt={activeNode.name} />
                <code className={styles.imageSnippet}>
                  ![{activeNode.name}]({activeNode.url})
                </code>
              </div>
            )}
          </>
        ) : (
          <div className={styles.empty}>
            <Icon name="file alternate outline" size="huge" />
            <p>Apri un file dall&apos;albero, oppure creane uno nuovo con «.md +».</p>
            <p className={styles.emptyHint}>
              Nell&apos;editor puoi incollare (Ctrl+V) o trascinare immagini, PDF e pagine HTML:
              vengono caricati nella cartella del file. Ctrl+S salva, e il salvataggio parte
              comunque da solo.
            </p>
          </div>
        )}
        <div className={styles.status}>
          {activeFile && <span>{STATUS_LABELS[activeFile.status]}</span>}
          {activeFile && <span>{activeFile.content.split('\n').length} righe</span>}
          {activeNode && activeNode.type === 'markdown' && <span>Markdown</span>}
          <span className={styles.statusNotice}>
            Copia modificata di PLANKA (sezione Document e tema), uso interno
          </span>
        </div>
        {docs.error && (
          <div className={styles.error} role="alert">
            {docs.error}
            <button type="button" aria-label="Chiudi avviso" onClick={docs.clearError}>
              ×
            </button>
          </div>
        )}
      </section>
    </div>
  );
});

export default Documents;
