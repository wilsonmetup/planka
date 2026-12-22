import React from 'react';
import classNames from 'classnames';
import { Link } from 'react-router';
import { Grid, Icon } from 'semantic-ui-react';

import Paths from '../../../constants/Paths';

import styles from './Projects.module.scss';

const GuidesSection = React.memo(() => (
  <div className={styles.wrapper}>
    <div className={styles.title}>
      <Icon name="book" className={styles.titleIcon} />
      Guide
    </div>
    <Grid>
      <Grid.Column className={styles.column}>
        <Link to={Paths.GUIDES} className={classNames(styles.card, styles.addButton)}>
          <div className={styles.addButtonCover} />
          <div className={styles.addButtonTitleWrapper}>
            <div className={styles.addButtonTitle}>
              <Icon name="book" size="big" className={styles.documentsIcon} />
              <div>Apri Guide</div>
              <div className={styles.documentsHint}>
                Come funziona tutto, spiegato in pagine condivise
              </div>
            </div>
          </div>
        </Link>
      </Grid.Column>
    </Grid>
  </div>
));

export default GuidesSection;
