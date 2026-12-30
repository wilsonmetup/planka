import React, { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import history from '../../../history';
import MarkdownEditor from '../../common/MarkdownEditor';
import Compare from './Compare';
import PagePicker, { buildPageLink } from './PagePicker';
import { flatten } from './tree';

import styles from './Guides.module.scss';

const PageEditor = React.memo(({ page, pages, data, onPublish, onUploadImage, onClose }) => {
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);
  const [parentId, setParentId] = useState(page.parentId || '');
  const [status, setStatus] = useState(null);
  const [initialPage] = useState(page);
  const [isComparing, setIsComparing] = useState(false);
  const [linkText, setLinkText] = useState(null);
  const [isSelectionInvalid, setIsSelectionInvalid] = useState(false);

  const editorRef = useRef(null);
  const editorWrapperRef = useRef(null);

  const isDirty =
    title !== initialPage.title ||
    content !== initialPage.content ||
    parentId !== (initialPage.parentId || '');

  const unblockRef = useRef(null);

  useEffect(() => {
    if (!isDirty) {
      return undefined;
    }

    unblockRef.current = history.block((transition) => {
      // eslint-disable-next-line no-alert
      if (window.confirm('Hai modifiche non pubblicate. Vuoi abbandonarle?')) {
        unblockRef.current();
        transition.retry();
      }
    });

    return () => unblockRef.current();
  }, [isDirty]);

  const publish = async (baseVersion) => {
    if (!isDirty) {
      onClose();
      return;
    }

    setStatus('saving');

    const result = await onPublish({
      title,
      content,
      baseVersion,
      ...(parentId !== (initialPage.parentId || '') && { parentId: parentId || null }),
    });

    if (result === 'published') {
      onClose();
    } else {
      setStatus(result);
    }
  };

  const handleCancel = () => {
    // eslint-disable-next-line no-alert
    if (!isDirty || window.confirm('Hai modifiche non pubblicate. Vuoi abbandonarle?')) {
      onClose();
    }
  };

  const openPicker = () => {
    const selection = window.getSelection();
    const isInEditor = editorWrapperRef.current.contains(selection.anchorNode);
    const text = isInEditor ? `${selection}`.trim() : '';

    // The link takes the place of the selection: anything but a piece of a line would be lost.
    const isAllowed = !isInEditor || selection.isCollapsed || (text && !text.includes('\n'));

    setIsSelectionInvalid(!isAllowed);
    setLinkText(isAllowed ? text : null);
  };

  const closePicker = () => {
    setLinkText(null);
    editorRef.current.focus();
  };

  const handlePageSelect = (item) => {
    editorRef.current.insert(buildPageLink(item, linkText));
    closePicker();
  };

  const handleUpload = useCallback((file) => onUploadImage(file), [onUploadImage]);

  const actionsRef = useRef({});
  actionsRef.current = { publish: () => publish(initialPage.version), cancel: handleCancel };
  const handleSubmit = useCallback(() => actionsRef.current.publish(), []);
  const handleEditorCancel = useCallback(() => actionsRef.current.cancel(), []);

  return (
    <div className={styles.editor}>
      <div className={styles.bar}>
        <label htmlFor="guide-parent" className={styles.parentField}>
          Dentro a
          <select
            id="guide-parent"
            className={styles.select}
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
          >
            <option value="">Primo livello</option>
            {flatten(pages, page.id).map((item) => (
              <option key={item.id} value={item.id}>
                {`${'\u00a0\u00a0'.repeat(item.depth)}${item.title}`}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-expanded={linkText !== null}
          className={styles.button}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => (linkText === null ? openPicker() : closePicker())}
        >
          Collega una pagina
        </button>
        <button type="button" className={styles.button} onClick={handleCancel}>
          Annulla
        </button>
        <button
          type="button"
          className={styles.buttonPrimary}
          disabled={status === 'saving' || !title.trim()}
          onClick={() => publish(initialPage.version)}
        >
          {status === 'saving' ? 'Pubblicazione…' : 'Pubblica'}
        </button>
      </div>
      {isSelectionInvalid && (
        <p role="alert" className={styles.fieldError}>
          Per collegare una pagina seleziona parole di una sola riga, oppure niente.
        </p>
      )}
      {linkText !== null && (
        <PagePicker
          data={data}
          pageId={page.id}
          onSelect={handlePageSelect}
          onClose={closePicker}
        />
      )}
      {status === 'conflict' && (
        <div role="alert" className={styles.conflict}>
          <span>
            Qualcuno ha pubblicato la versione {page.version} mentre scrivevi. Il tuo testo è ancora
            qui.
          </span>
          <button type="button" className={styles.button} onClick={() => publish(page.version)}>
            Pubblica il mio testo
          </button>
          <button
            type="button"
            aria-expanded={isComparing}
            className={styles.button}
            onClick={() => setIsComparing(!isComparing)}
          >
            {isComparing ? 'Chiudi il confronto' : 'Confronta'}
          </button>
          <span className={styles.muted}>L&apos;altra versione resta fra le versioni.</span>
        </div>
      )}
      {status === 'conflict' && isComparing && (
        <Compare
          older={{
            label: `Versione ${page.version}, pubblicata`,
            title: page.title,
            content: page.content,
          }}
          newer={{ label: 'Il mio testo', title, content }}
        />
      )}
      <input
        aria-label="Titolo della pagina"
        className={styles.titleInput}
        maxLength={255}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <MarkdownEditor
        ref={editorWrapperRef}
        editorRef={editorRef}
        defaultValue={initialPage.content}
        onChange={setContent}
        onSubmit={handleSubmit}
        onCancel={handleEditorCancel}
        onFileUpload={handleUpload}
      />
    </div>
  );
});

PageEditor.propTypes = {
  /* eslint-disable react/forbid-prop-types */
  page: PropTypes.object.isRequired,
  pages: PropTypes.array.isRequired,
  data: PropTypes.object.isRequired,
  /* eslint-enable react/forbid-prop-types */
  onPublish: PropTypes.func.isRequired,
  onUploadImage: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default PageEditor;
