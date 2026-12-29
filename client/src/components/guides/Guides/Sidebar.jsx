import React, { useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Link } from 'react-router';
import { Icon } from 'semantic-ui-react';

import InlineForm from './InlineForm';
import { flatten, getAncestors, groupByParent, matchesFilter } from './tree';
import { buildPagePath } from './useGuides';

import styles from './Guides.module.scss';

const Sidebar = React.memo(
  ({ guides, pageId, filter, isOpen, isTrashOpen, onFilterChange, onNavigate, onTrashOpen }) => {
    const [closedIds, setClosedIds] = useState([]);
    const [form, setForm] = useState(null);

    const { spaces, space, pages } = guides;
    const groups = groupByParent(pages);
    const ancestorIds = getAncestors(
      pages,
      pages.find(({ id }) => id === pageId),
    ).map(({ id }) => id);

    const toggle = (id) =>
      setClosedIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
      );

    const renderLink = (page) => (
      <Link
        to={buildPagePath(page.id)}
        aria-current={page.id === pageId ? 'page' : undefined}
        className={classNames(styles.treeLink, page.id === pageId && styles.treeLinkActive)}
        onClick={onNavigate}
      >
        {page.title}
      </Link>
    );

    const renderLevel = (key) => (
      <ul className={styles.treeList}>
        {groups[key].map((page) => {
          const hasChildren = !!groups[page.id];
          const isExpanded = !closedIds.includes(page.id) || ancestorIds.includes(page.id);

          return (
            <li key={page.id}>
              <div className={styles.treeRow}>
                {hasChildren ? (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={`${isExpanded ? 'Chiudi' : 'Apri'} ${page.title}`}
                    className={styles.caret}
                    onClick={() => toggle(page.id)}
                  >
                    <Icon fitted name={isExpanded ? 'caret down' : 'caret right'} />
                  </button>
                ) : (
                  <span className={styles.caret} />
                )}
                {renderLink(page)}
              </div>
              {hasChildren && isExpanded && renderLevel(page.id)}
            </li>
          );
        })}
      </ul>
    );

    const found = filter.trim()
      ? flatten(pages).filter((page) => matchesFilter(page, filter))
      : null;

    const closeForm = () => setForm(null);

    const submitForm = async (value) => {
      const { type } = form;
      let result;

      if (type === 'space') {
        result = await guides.createSpace(value);
      } else if (type === 'rename') {
        result = await guides.renameSpace(value);
      } else {
        result = await guides.createPage(value, type === 'child' ? pageId : null);
      }

      closeForm();
      return result;
    };

    return (
      <nav aria-label="Pagine" className={classNames(styles.sidebar, isOpen && styles.sidebarOpen)}>
        {space && (
          <>
            <div className={styles.spaceRow}>
              <select
                aria-label="Spazio"
                className={styles.spaceSelect}
                value={space.id}
                onChange={(event) => guides.chooseSpace(event.target.value)}
              >
                {spaces.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Rinomina lo spazio"
                title="Rinomina lo spazio"
                onClick={() => setForm({ type: 'rename' })}
              >
                <Icon fitted name="pencil" />
              </button>
            </div>
            <input
              type="search"
              aria-label="Filtra per titolo o etichetta"
              placeholder="Filtra per titolo o etichetta"
              className={styles.input}
              value={filter}
              onChange={(event) => onFilterChange(event.target.value)}
            />
            <div className={styles.tree}>
              {found && found.length === 0 && (
                <p className={styles.hint}>Nessuna pagina con questo titolo o etichetta.</p>
              )}
              {found && (
                <ul className={styles.treeList}>
                  {found.map((page) => (
                    <li key={page.id} className={styles.treeRow}>
                      {renderLink(page)}
                    </li>
                  ))}
                </ul>
              )}
              {!found && groups.root && renderLevel('root')}
              {!found && !groups.root && <p className={styles.hint}>Questo spazio è vuoto.</p>}
            </div>
          </>
        )}
        <div className={styles.sidebarActions}>
          {form ? (
            <InlineForm
              key={form.type}
              autoFocus
              label={
                form.type === 'space' || form.type === 'rename' ? 'Nome dello spazio' : 'Titolo'
              }
              placeholder={
                form.type === 'space' || form.type === 'rename'
                  ? 'Nome dello spazio'
                  : 'Titolo della pagina'
              }
              defaultValue={form.type === 'rename' ? space.name : ''}
              submitLabel={form.type === 'rename' ? 'Rinomina' : 'Crea'}
              onSubmit={submitForm}
              onCancel={closeForm}
            />
          ) : (
            <>
              {space && (
                <button
                  type="button"
                  className={styles.button}
                  onClick={() => setForm({ type: 'page' })}
                >
                  Nuova pagina
                </button>
              )}
              {space && pageId && (
                <button
                  type="button"
                  className={styles.button}
                  onClick={() => setForm({ type: 'child' })}
                >
                  Sottopagina
                </button>
              )}
              <button
                type="button"
                className={styles.button}
                onClick={() => setForm({ type: 'space' })}
              >
                Nuovo spazio
              </button>
              <button
                type="button"
                aria-pressed={isTrashOpen}
                className={styles.button}
                onClick={onTrashOpen}
              >
                Cestino
              </button>
            </>
          )}
        </div>
        <p className={styles.notice}>Copia modificata di PLANKA (sezione Guide), uso interno</p>
      </nav>
    );
  },
);

Sidebar.propTypes = {
  guides: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  pageId: PropTypes.string,
  filter: PropTypes.string.isRequired,
  isOpen: PropTypes.bool.isRequired,
  isTrashOpen: PropTypes.bool.isRequired,
  onFilterChange: PropTypes.func.isRequired,
  onNavigate: PropTypes.func.isRequired,
  onTrashOpen: PropTypes.func.isRequired,
};

Sidebar.defaultProps = {
  pageId: undefined,
};

export default Sidebar;
