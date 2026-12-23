/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import { useSelector } from 'react-redux';

import selectors from '../../../selectors';
import Header from '../Header';
import PromoBanner from '../PromoBanner/PromoBanner';
import Favorites from '../Favorites';
import HomeActions from '../HomeActions';
import Project from '../../projects/Project';
import BoardActions from '../../boards/BoardActions';
import Paths from '../../../constants/Paths';

import styles from './Fixed.module.scss';

const Fixed = React.memo(() => {
  const { projectId } = useSelector(selectors.selectPath);
  const board = useSelector(selectors.selectCurrentBoard);
  const pathsMatch = useSelector(selectors.selectPathsMatch);
  const isFullPage =
    !!pathsMatch &&
    [Paths.DOCUMENTS, Paths.GUIDES, Paths.GUIDE_PAGES, Paths.GIT, Paths.GIT_COMMITS].includes(
      pathsMatch.pattern.path,
    );

  return (
    <div className={styles.wrapper}>
      <Header />
      <PromoBanner />
      {!isFullPage && <Favorites />}
      {projectId === undefined && !isFullPage && <HomeActions />}
      {projectId && <Project />}
      {board && !board.isFetching && <BoardActions />}
    </div>
  );
});

export default Fixed;
