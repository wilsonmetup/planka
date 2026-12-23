/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import Config from './Config';

const ROOT = `${Config.BASE_PATH}/`;
const LOGIN = `${Config.BASE_PATH}/login`;
const PROJECTS = `${Config.BASE_PATH}/projects/:id`;
const BOARDS = `${Config.BASE_PATH}/boards/:id`;
const CARDS = `${Config.BASE_PATH}/cards/:id`;
const DOCUMENTS = `${Config.BASE_PATH}/documents`;
const GUIDES = `${Config.BASE_PATH}/guides`;
const GUIDE_PAGES = `${Config.BASE_PATH}/guides/:id`;
const GIT = `${Config.BASE_PATH}/git`;
const GIT_COMMITS = `${Config.BASE_PATH}/git/:id/:hash`;

export default {
  ROOT,
  LOGIN,
  PROJECTS,
  BOARDS,
  CARDS,
  DOCUMENTS,
  GUIDES,
  GUIDE_PAGES,
  GIT,
  GIT_COMMITS,
};
