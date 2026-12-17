import React from 'react';
import classNames from 'classnames';
import { Link } from 'react-router';
import { Grid, Icon } from 'semantic-ui-react';

import Paths from '../../../constants/Paths';

import styles from './Projects.module.scss';

const DocumentsSection = React.memo(() => (
  <div className={styles.wrapper}>
    <div className={styles.title}>
      <Icon name="file alternate" className={styles.titleIcon} />
      Document
    </div>
    <Grid>
      <Grid.Column className={styles.column}>
        <Link to={Paths.DOCUMENTS} className={classNames(styles.card, styles.addButton)}>
          <div className={styles.addButtonCover} />
          <div className={styles.addButtonTitleWrapper}>
            <div className={styles.addButtonTitle}>
              <Icon name="folder open outline" size="big" className={styles.documentsIcon} />
              <div>Apri Document</div>
              <div className={styles.documentsHint}>Cartelle, file markdown e immagini condivisi</div>
            </div>
          </div>
        </Link>
      </Grid.Column>
    </Grid>
  </div>
));

export default DocumentsSection;
