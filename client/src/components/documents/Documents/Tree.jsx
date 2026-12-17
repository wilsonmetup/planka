import React, { useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Icon } from 'semantic-ui-react';

import NameInput from './NameInput';

import styles from './Documents.module.scss';

const ICON_BY_TYPE = {
  folder: 'folder',
  markdown: 'file alternate outline',
  image: 'file image outline',
  pdf: 'file pdf outline',
  html: 'file code outline',
};

const DRAG_TYPE = 'application/x-planka-document-node';

const Tree = React.memo(({ docs, parentId, depth, creating, onCreateSubmit, onCreateCancel }) => {
  const [renamingId, setRenamingId] = useState(null);
  const [dropTargetId, setDropTargetId] = useState(null);

  const handleDragOver = (event, id) => {
    event.preventDefault();
    event.stopPropagation();
    setDropTargetId(id);
  };

  const handleDrop = (event, folderId) => {
    event.preventDefault();
    event.stopPropagation();
    setDropTargetId(null);

    const movedId = event.dataTransfer.getData(DRAG_TYPE);

    if (movedId) {
      if (movedId !== folderId) {
        docs.updateNode(movedId, { parentId: folderId });
      }
    } else if (event.dataTransfer.files.length > 0) {
      docs.uploadFiles([...event.dataTransfer.files], folderId);
    }
  };

  const children = docs.getChildren(parentId);
  const isCreatingHere = creating && (creating.parentId || null) === (parentId || null);

  return (
    <ul className={styles.treeList} role={depth === 0 ? 'tree' : 'group'}>
      {isCreatingHere && (
        <li className={styles.treeRow} style={{ paddingLeft: `${depth + 0.75}rem` }}>
          <Icon name={ICON_BY_TYPE[creating.type]} className={styles.treeIcon} />
          <NameInput
            defaultValue=""
            placeholder={creating.type === 'folder' ? 'Nome cartella' : 'nome-file.md'}
            onSubmit={onCreateSubmit}
            onCancel={onCreateCancel}
          />
        </li>
      )}
      {children.map((node) => {
        const isFolder = node.type === 'folder';
        const isExpanded = isFolder && docs.expandedIds.has(node.id);

        return (
          <li
            key={node.id}
            role="treeitem"
            aria-expanded={isFolder ? isExpanded : undefined}
            aria-selected={docs.selectedId === node.id}
          >
            {renamingId === node.id ? (
              <div className={styles.treeRow} style={{ paddingLeft: `${depth + 0.75}rem` }}>
                <Icon name={ICON_BY_TYPE[node.type]} className={styles.treeIcon} />
                <NameInput
                  defaultValue={node.name}
                  onSubmit={(name) => {
                    setRenamingId(null);
                    if (name !== node.name) {
                      docs.updateNode(node.id, { name });
                    }
                  }}
                  onCancel={() => setRenamingId(null)}
                />
              </div>
            ) : (
              <div
                className={classNames(
                  styles.treeRow,
                  docs.selectedId === node.id && styles.treeRowSelected,
                  dropTargetId === node.id && styles.treeRowDropTarget,
                )}
                style={{ paddingLeft: `${depth + 0.75}rem` }}
                draggable
                onDragStart={(event) => event.dataTransfer.setData(DRAG_TYPE, node.id)}
                onDragOver={isFolder ? (event) => handleDragOver(event, node.id) : undefined}
                onDragLeave={() => setDropTargetId(null)}
                onDrop={isFolder ? (event) => handleDrop(event, node.id) : undefined}
              >
                <button
                  type="button"
                  className={styles.treeButton}
                  title={node.name}
                  onClick={() => docs.openNode(node)}
                  onKeyDown={(event) => event.key === 'F2' && setRenamingId(node.id)}
                >
                  <span className={styles.treeCaret}>
                    {isFolder && <Icon fitted name={isExpanded ? 'caret down' : 'caret right'} />}
                  </span>
                  <Icon
                    name={isFolder && isExpanded ? 'folder open' : ICON_BY_TYPE[node.type]}
                    className={classNames(styles.treeIcon, isFolder && styles.treeIconFolder)}
                  />
                  <span className={styles.treeName}>{node.name}</span>
                </button>
                <span className={styles.treeActions}>
                  <button
                    type="button"
                    aria-label={`Rinomina ${node.name}`}
                    title="Rinomina (F2)"
                    onClick={() => setRenamingId(node.id)}
                  >
                    <Icon fitted name="pencil" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Elimina ${node.name}`}
                    title="Elimina"
                    onClick={() => docs.removeNode(node)}
                  >
                    <Icon fitted name="trash alternate outline" />
                  </button>
                </span>
              </div>
            )}
            {isExpanded && (
              <Tree
                docs={docs}
                parentId={node.id}
                depth={depth + 1}
                creating={creating}
                onCreateSubmit={onCreateSubmit}
                onCreateCancel={onCreateCancel}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
});

Tree.propTypes = {
  docs: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  parentId: PropTypes.string,
  depth: PropTypes.number,
  creating: PropTypes.shape({
    type: PropTypes.string.isRequired,
    parentId: PropTypes.string,
  }),
  onCreateSubmit: PropTypes.func.isRequired,
  onCreateCancel: PropTypes.func.isRequired,
};

Tree.defaultProps = {
  parentId: null,
  depth: 0,
  creating: null,
};

export { DRAG_TYPE };
export default Tree;
