import React, { useCallback, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Loader } from 'semantic-ui-react';

import Markdown from '../../common/Markdown';

import styles from './Documents.module.scss';

const AUTOSAVE_DELAY = 1500;

const Editor = React.memo(({ node, file, viewMode, onChange, onSave, onUploadImages }) => {
  const textareaRef = useRef(null);
  const gutterRef = useRef(null);

  useEffect(() => {
    if (!file || file.status !== 'dirty') {
      return undefined;
    }

    const timeout = setTimeout(() => onSave(node.id), AUTOSAVE_DELAY);
    return () => clearTimeout(timeout);
  }, [file, node.id, onSave]);

  const insertImages = useCallback(
    async (fileList) => {
      const images = [...fileList].filter(
        (item) => item.type.startsWith('image/') || item.type === 'application/pdf',
      );

      if (images.length === 0) {
        return false;
      }

      const textarea = textareaRef.current;
      const start = textarea ? textarea.selectionStart : file.content.length;
      const end = textarea ? textarea.selectionEnd : start;
      const uploaded = await onUploadImages(images, node.parentId);

      const snippet = uploaded
        .filter((item) => item.type !== 'folder' && item.type !== 'markdown')
        .map((item) =>
          item.type === 'image' ? `![${item.name}](${item.url})` : `[${item.name}](${item.url})`,
        )
        .join('\n');

      if (snippet) {
        const current = textareaRef.current ? textareaRef.current.value : file.content;
        onChange(node.id, `${current.slice(0, start)}${snippet}${current.slice(end)}`);
      }

      return true;
    },
    [file, node.id, node.parentId, onChange, onUploadImages],
  );

  if (!file) {
    return (
      <div className={styles.editorLoader}>
        <Loader active inline="centered" />
      </div>
    );
  }

  const lineCount = file.content.split('\n').length;

  return (
    <div className={classNames(styles.panes, styles[`panes_${viewMode}`])}>
      {viewMode !== 'preview' && (
        <div className={styles.source}>
          <div ref={gutterRef} className={styles.gutter} aria-hidden="true">
            {Array.from({ length: lineCount }, (_, index) => (
              <div key={index}>{index + 1}</div>
            ))}
          </div>
          <textarea
            ref={textareaRef}
            className={styles.code}
            value={file.content}
            spellCheck={false}
            wrap="off"
            aria-label={`Sorgente markdown di ${node.name}`}
            onChange={(event) => onChange(node.id, event.target.value)}
            onScroll={(event) => {
              gutterRef.current.scrollTop = event.target.scrollTop;
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 's') {
                event.preventDefault();
                onSave(node.id);
              } else if (event.key === 'Tab' && !event.shiftKey) {
                event.preventDefault();
                const { selectionStart, selectionEnd, value } = event.target;
                onChange(
                  node.id,
                  `${value.slice(0, selectionStart)}  ${value.slice(selectionEnd)}`,
                );
                requestAnimationFrame(() => {
                  textareaRef.current.selectionStart = selectionStart + 2;
                  textareaRef.current.selectionEnd = selectionStart + 2;
                });
              }
            }}
            onPaste={(event) => {
              if (event.clipboardData.files.length > 0) {
                event.preventDefault();
                insertImages(event.clipboardData.files);
              }
            }}
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes('Files')) {
                event.preventDefault();
              }
            }}
            onDrop={(event) => {
              if (event.dataTransfer.files.length > 0) {
                event.preventDefault();
                insertImages(event.dataTransfer.files);
              }
            }}
          />
        </div>
      )}
      {viewMode !== 'edit' && (
        <div className={styles.preview}>
          {file.content.trim() ? (
            <Markdown>{file.content}</Markdown>
          ) : (
            <p className={styles.previewEmpty}>Il documento è vuoto: scrivi o incolla del markdown.</p>
          )}
        </div>
      )}
    </div>
  );
});

Editor.propTypes = {
  node: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  file: PropTypes.shape({
    content: PropTypes.string.isRequired,
    status: PropTypes.string.isRequired,
  }),
  viewMode: PropTypes.oneOf(['edit', 'split', 'preview']).isRequired,
  onChange: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  onUploadImages: PropTypes.func.isRequired,
};

Editor.defaultProps = {
  file: undefined,
};

export default Editor;
