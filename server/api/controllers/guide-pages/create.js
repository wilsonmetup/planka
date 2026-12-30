const { idInput } = require('../../../utils/inputs');
const { canMovePage, normalizeTitle } = require('../../../utils/guides');

const Errors = {
  SPACE_NOT_FOUND: {
    spaceNotFound: 'Space not found',
  },
  INVALID_TITLE: {
    invalidTitle: 'Invalid title',
  },
  INVALID_PARENT: {
    invalidParent: 'Invalid parent page',
  },
};

module.exports = {
  inputs: {
    spaceId: {
      ...idInput,
      required: true,
    },
    parentId: {
      ...idInput,
      allowNull: true,
    },
    title: {
      type: 'string',
      maxLength: 1024,
      required: true,
    },
    content: {
      type: 'string',
      maxLength: 1048576,
    },
  },

  exits: {
    spaceNotFound: {
      responseType: 'notFound',
    },
    invalidTitle: {
      responseType: 'unprocessableEntity',
    },
    invalidParent: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const parentId = inputs.parentId || null;
    const title = normalizeTitle(inputs.title);

    if (!title) {
      throw Errors.INVALID_TITLE;
    }

    const { spaces, pages } = await sails.helpers.guides.getTree();
    const space = spaces.find(({ id }) => id === inputs.spaceId);

    if (!space) {
      throw Errors.SPACE_NOT_FOUND;
    }

    if (!canMovePage(pages, null, parentId, space.id)) {
      throw Errors.INVALID_PARENT;
    }

    const text = { title, content: inputs.content || '' };

    const page = await GuidePage.qm.createOne({
      ...text,
      parentId,
      spaceId: space.id,
      version: 1,
      labels: [],
    });

    await GuidePageVersion.qm.createOne({
      ...text,
      number: 1,
      pageId: page.id,
      userId: currentUser.id,
    });

    await GuidePageLink.qm.replaceByPage(page);
    await sails.helpers.guides.broadcastChange(page.id, this.req);

    return {
      item: page,
    };
  },
};
