/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Divider, Header, Image, Loader, Tab } from 'semantic-ui-react';

import version from '../../../version';
import Markdown from '../Markdown';

import logo from '../../../assets/images/logo.png';
import changelogUrl from '../../../../../CHANGELOG.md?url';

import styles from './AboutPane.module.scss';

const AboutPane = React.memo(() => {
  const [t] = useTranslation();
  const [whatsNew, setWhatsNew] = useState(null);

  useEffect(() => {
    async function fetchWhatsNew() {
      let response;
      try {
        response = await fetch(changelogUrl);
      } catch {
        return;
      }

      const text = await response.text();
      setWhatsNew(text);
    }

    fetchWhatsNew();
  }, []);

  return (
    <Tab.Pane attached={false} className={styles.wrapper}>
      <Image centered src={logo} size="tiny" />
      <div className={styles.name}>MetUp</div>
      <p className={styles.notice}>
        Copia modificata di{' '}
        <a href="https://github.com/plankanban/planka" target="_blank" rel="noreferrer">
          PLANKA
        </a>{' '}
        Community v{version}, per uso interno.
        <br />
        Copyright (c) 2024 PLANKA Software GmbH,{' '}
        <a
          href="https://github.com/plankanban/planka/blob/master/LICENSE.md"
          target="_blank"
          rel="noreferrer"
        >
          Fair Use License
        </a>
      </p>
      <Divider horizontal>
        <Header as="h4">
          {t('common.whatsNew', {
            context: 'title',
          })}
        </Header>
      </Divider>
      {whatsNew ? (
        <Markdown>{whatsNew}</Markdown>
      ) : (
        <Loader active inverted inline="centered" size="small" />
      )}
    </Tab.Pane>
  );
});

export default AboutPane;
