import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Link, useLocation, useNavigate } from 'react-router';
import { Icon } from 'semantic-ui-react';
import { ThemeProvider } from '@gravity-ui/uikit';

import revealHeading from '../../../utils/reveal-heading';
import { useTheme } from '../../../utils/theme';
import Markdown from '../../common/Markdown';
import Aside from './Aside';
import Author, { formatDate, getAuthorName } from './Author';
import Comments from './Comments';
import Compare from './Compare';
import PageEditor from './PageEditor';
import Versions from './Versions';
import { getAncestors } from './tree';
import { buildPagePath } from './useGuides';

import styles from './Guides.module.scss';

const WORDS_PER_MINUTE = 200;

const getReadingMinutes = (content) =>
  Math.max(1, Math.round(content.split(/\s+/).length / WORDS_PER_MINUTE));

const MAX_CITING_TITLES = 5;

const buildCitedWarning = (citedBy) => {
  if (citedBy.length === 0) {
    return '';
  }

  const titles = citedBy.slice(0, MAX_CITING_TITLES).map(({ title }) => `«${title}»`);
  const rest = citedBy.length - titles.length;

  return `\n\nÈ citata da ${titles.join(', ')}${rest > 0 ? ` e altre ${rest}` : ''}: finché resta nel cestino, quei link non si aprono.`;
};

const Page = React.memo(({ guides, onLabelSelect }) => {
  const { page, pages, space } = guides;
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const isNew = !!location.state && location.state.newPageId === page.id;

  const [isEditing, setIsEditing] = useState(isNew);
  const [oldVersion, setOldVersion] = useState(null);
  const [comparedVersion, setComparedVersion] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [headings, setHeadings] = useState([]);
  const [activeHeadingId, setActiveHeadingId] = useState();

  const bodyRef = useRef(null);
  const scrollerRef = useRef(null);

  const shown = isHistoryOpen && oldVersion ? oldVersion : page;
  const shownNumber = oldVersion ? oldVersion.number : page.version;

  // Whoever has this page open may see a new version published: the two sides must stay different.
  const isComparing = isHistoryOpen && !!comparedVersion && comparedVersion.number !== shownNumber;

  const [older, newer] = isComparing
    ? [{ ...shown, number: shownNumber }, comparedVersion]
        .sort((a, b) => a.number - b.number)
        .map(({ number, title, content }) => ({ label: `Versione ${number}`, title, content }))
    : [];

  useEffect(() => {
    if (isNew) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [isNew, location.pathname, navigate]);

  useEffect(() => {
    if (isEditing || !bodyRef.current) {
      return undefined;
    }

    const elements = [...bodyRef.current.querySelectorAll('h1, h2, h3')];

    const nextHeadings = elements.map((element, index) => {
      element.id = `guide-heading-${index}`; // eslint-disable-line no-param-reassign

      return {
        id: element.id,
        level: Number(element.tagName[1]),
        text: element.textContent.trim(),
      };
    });

    setHeadings(nextHeadings);

    const { current: scroller } = scrollerRef;

    const handleScroll = () => {
      const top = scroller.getBoundingClientRect().top + 80;
      const passed = elements.filter((element) => element.getBoundingClientRect().top <= top);
      const isAtEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      const active = isAtEnd && scroller.scrollTop > 0 ? elements : passed;

      setActiveHeadingId((active[active.length - 1] || elements[0] || {}).id);
    };

    handleScroll();
    scroller.addEventListener('scroll', handleScroll, { passive: true });

    return () => scroller.removeEventListener('scroll', handleScroll);
  }, [isEditing, isComparing, shown.content]);

  const heading = !isEditing && location.state && location.state.heading;

  useEffect(
    () => (heading ? revealHeading(() => bodyRef.current, heading) : undefined),
    [heading, location.key],
  );

  const selectVersion = async (number) => {
    setOldVersion(number === page.version ? null : await guides.getVersion(number));
  };

  const compareVersion = async (number) => {
    if (number === page.version) {
      setComparedVersion({ number, title: page.title, content: page.content });
    } else {
      setComparedVersion(number && (await guides.getVersion(number)));
    }
  };

  const closeHistory = () => {
    setIsHistoryOpen(false);
    setOldVersion(null);
    setComparedVersion(null);
  };

  const restore = async () => {
    const result = await guides.publish({
      title: oldVersion.title,
      content: oldVersion.content,
      baseVersion: page.version,
    });

    if (result === 'published') {
      closeHistory();
    }
  };

  const handleDelete = () => {
    const hasChildren = pages.some(({ parentId }) => parentId === page.id);
    const question = hasChildren
      ? `Spostare nel cestino «${page.title}» e tutte le sue sottopagine? Si recuperano per 30 giorni.`
      : `Spostare nel cestino «${page.title}»? Si recupera per 30 giorni.`;

    // eslint-disable-next-line no-alert
    if (window.confirm(`${question}${buildCitedWarning(page.citedBy)}`)) {
      guides.removePage();
    }
  };

  const [latest] = page.versions;
  const author = latest && page.users.find(({ id }) => id === latest.userId);

  if (isEditing) {
    return (
      <div ref={scrollerRef} className={classNames(styles.main, styles.mainWide)}>
        <ThemeProvider theme={theme}>
          <PageEditor
            page={page}
            pages={pages}
            data={guides.data}
            onPublish={guides.publish}
            onUploadImage={guides.uploadImage}
            onClose={() => setIsEditing(false)}
          />
        </ThemeProvider>
      </div>
    );
  }

  return (
    <>
      <div ref={scrollerRef} className={classNames(styles.main, isComparing && styles.mainWide)}>
        <div className={styles.bar}>
          <nav aria-label="Percorso" className={styles.breadcrumbs}>
            {space && space.name}
            {getAncestors(pages, page).map((item) => (
              <React.Fragment key={item.id}>
                {' / '}
                <Link to={buildPagePath(item.id)}>{item.title}</Link>
              </React.Fragment>
            ))}
          </nav>
          <button
            type="button"
            aria-expanded={isHistoryOpen}
            className={styles.button}
            onClick={() => (isHistoryOpen ? closeHistory() : setIsHistoryOpen(true))}
          >
            Versione {page.version}
          </button>
          <button
            type="button"
            className={styles.buttonPrimary}
            onClick={() => {
              closeHistory();
              setIsEditing(true);
            }}
          >
            Modifica
          </button>
          <button
            type="button"
            aria-label="Elimina la pagina"
            title="Elimina la pagina"
            className={styles.iconButton}
            onClick={handleDelete}
          >
            <Icon fitted name="trash alternate outline" />
          </button>
        </div>
        {isHistoryOpen && (
          <Versions
            page={page}
            shownVersion={shownNumber}
            comparedVersion={isComparing ? comparedVersion.number : undefined}
            onSelect={selectVersion}
            onCompare={compareVersion}
            onRestore={restore}
          />
        )}
        <article className={classNames(styles.article, isComparing && styles.articleWide)}>
          <h1 className={styles.title}>{shown.title}</h1>
          {latest && (
            <p className={styles.byline}>
              <Author user={author} />
              {getAuthorName(author)}, aggiornata il {formatDate(latest.createdAt)} ·{' '}
              {getReadingMinutes(shown.content)} min di lettura
            </p>
          )}
          <ThemeProvider theme={theme}>
            {isComparing ? (
              <Compare older={older} newer={newer} />
            ) : (
              <div ref={bodyRef} className={styles.body}>
                {shown.content.trim() ? (
                  <Markdown>{shown.content}</Markdown>
                ) : (
                  <p className={styles.muted}>
                    Pagina ancora vuota. Premi «Modifica» per scriverla.
                  </p>
                )}
              </div>
            )}
          </ThemeProvider>
        </article>
        <Comments
          comments={page.comments}
          users={page.users}
          onCreate={guides.addComment}
          onDelete={guides.removeComment}
        />
      </div>
      {!isComparing && (
        <Aside
          page={page}
          headings={headings}
          activeHeadingId={activeHeadingId}
          guides={guides}
          onLabelSelect={onLabelSelect}
        />
      )}
    </>
  );
});

Page.propTypes = {
  guides: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
  onLabelSelect: PropTypes.func.isRequired,
};

export default Page;
