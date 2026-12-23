import React from 'react';
import classNames from 'classnames';
import { Link } from 'react-router';
import { Grid, Icon } from 'semantic-ui-react';

import Paths from '../../../constants/Paths';

import styles from './Projects.module.scss';

const GitSection = React.memo(() => (
  <div className={styles.wrapper}>
    <div className={styles.title}>
      <Icon name="code branch" className={styles.titleIcon} />
      Git
    </div>
    <Grid>
      <Grid.Column className={styles.column}>
        <Link to={Paths.GIT} className={classNames(styles.card, styles.addButton)}>
          <div className={styles.addButtonCover} />
          <div className={styles.addButtonTitleWrapper}>
            <div className={styles.addButtonTitle}>
              <Icon name="code branch" size="big" className={styles.documentsIcon} />
              <div>Apri Git</div>
              <div className={styles.documentsHint}>
                I commit dei progetti, con le modifiche e i commenti
              </div>
            </div>
          </div>
        </Link>
      </Grid.Column>
    </Grid>
  </div>
));

export default GitSection;
