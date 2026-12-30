import React, { useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Link } from 'react-router';
import { Icon } from 'semantic-ui-react';

import Paths from '../../../constants/Paths';
import Attachments from './Attachments';
import InlineForm from './InlineForm';
import { buildPagePath } from './useGuides';

import styles from './Guides.module.scss';

const CARD_REGEX = /(?:\/cards\/|^)(\d+)\/?(?:[?#].*)?$/;

const Aside = React.memo(({ page, headings, activeHeadingId, guides, onLabelSelect }) => {
  const [isLinkInvalid, setIsLinkInvalid] = useState(false);

  const handleCardSubmit = (value) => {
    const match = value.match(CARD_REGEX);
    setIsLinkInvalid(!match);

    return match ? guides.linkCard(match[1]) : null;
  };

  return (
    <aside className={styles.aside} aria-label="Informazioni sulla pagina">
      {headings.length > 1 && (
        <section>
          <h2 className={styles.asideTitle}>In questa pagina</h2>
          <ul className={styles.toc}>
            {headings.map((heading) => (
              <li key={heading.id}>
                <button
                  type="button"
                  className={classNames(
                    styles.tocLink,
                    heading.level > 2 && styles.tocLinkNested,
                    heading.id === activeHeadingId && styles.tocLinkActive,
                  )}
                  onClick={() =>
                    document
                      .getElementById(heading.id)
                      .scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                >
                  {heading.text}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {page.citedBy.length > 0 && (
        <section>
          <h2 className={styles.asideTitle}>Citata da</h2>
          <ul className={styles.cards}>
            {page.citedBy.map((item) => (
              <li key={item.id} className={styles.card}>
                <Link to={buildPagePath(item.id)} className={styles.cardLink}>
                  {item.title}
                  <span className={styles.muted}>{item.spaceName}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className={styles.asideTitle}>Card collegate</h2>
        <ul className={styles.cards}>
          {page.cards.map((card) => (
            <li key={card.id} className={styles.card}>
              <Link to={Paths.CARDS.replace(':id', card.id)} className={styles.cardLink}>
                {card.name}
                <span className={styles.muted}>
                  {[card.boardName, card.listName].filter(Boolean).join(', ')}
                </span>
              </Link>
              <button
                type="button"
                aria-label={`Scollega ${card.name}`}
                title="Scollega"
                className={styles.iconButton}
                onClick={() => guides.unlinkCard(card.id)}
              >
                <Icon fitted name="close" />
              </button>
            </li>
          ))}
        </ul>
        <InlineForm
          label="Link della card da collegare"
          placeholder="Link di una card"
          submitLabel="Collega"
          onSubmit={handleCardSubmit}
        />
        {isLinkInvalid && (
          <p role="alert" className={styles.fieldError}>
            Serve il link di una card, per esempio …/cards/123.
          </p>
        )}
      </section>
      <section>
        <h2 className={styles.asideTitle}>Etichette</h2>
        <ul className={styles.labels}>
          {page.labels.map((label) => (
            <li key={label} className={styles.label}>
              <button type="button" title="Filtra le pagine" onClick={() => onLabelSelect(label)}>
                {label}
              </button>
              <button
                type="button"
                aria-label={`Togli l'etichetta ${label}`}
                onClick={() => guides.setLabels(page.labels.filter((item) => item !== label))}
              >
                <Icon fitted name="close" />
              </button>
            </li>
          ))}
        </ul>
        <InlineForm
          label="Nuova etichetta"
          placeholder="Nuova etichetta"
          submitLabel="Aggiungi"
          onSubmit={(value) => guides.setLabels([...page.labels, value])}
        />
      </section>
      <Attachments
        attachments={page.attachments}
        onAdd={guides.addAttachment}
        onRemove={guides.removeAttachment}
      />
    </aside>
  );
});

Aside.propTypes = {
  /* eslint-disable react/forbid-prop-types */
  page: PropTypes.object.isRequired,
  headings: PropTypes.array.isRequired,
  guides: PropTypes.object.isRequired,
  /* eslint-enable react/forbid-prop-types */
  activeHeadingId: PropTypes.string,
  onLabelSelect: PropTypes.func.isRequired,
};

Aside.defaultProps = {
  activeHeadingId: undefined,
};

export default Aside;
