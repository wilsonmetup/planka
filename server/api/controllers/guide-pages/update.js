const { idInput } = require('../../../utils/inputs');
const {
  canMovePage,
  normalizeLabels,
  normalizeTitle,
  planRevision,
} = require('../../../utils/guides');

const Errors = {
  PAGE_NOT_FOUND: {
    pageNotFound: 'Page not found',
  },
  INVALID_TITLE: {
    invalidTitle: 'Invalid title',
  },
  INVALID_LABELS: {
    invalidLabels: 'Invalid labels',
  },
  INVALID_PARENT: {
    invalidParent: 'Invalid parent page',
  },
  VERSION_CONFLICT: {
    versionConflict: 'Page was changed by someone else',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    title: {
      type: 'string',
      maxLength: 1024,
    },
    content: {
      type: 'string',
      maxLength: 1048576,
    },
    parentId: {
      ...idInput,
      allowNull: true,
    },
    labels: {
      type: 'json',
    },
    baseVersion: {
      type: 'number',
      isInteger: true,
    },
  },

  exits: {
    pageNotFound: {
      responseType: 'notFound',
    },
    invalidTitle: {
      responseType: 'unprocessableEntity',
    },
    invalidLabels: {
      responseType: 'unprocessableEntity',
    },
    invalidParent: {
      responseType: 'unprocessableEntity',
    },
    versionConflict: {
      responseType: 'conflict',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const page = await sails.helpers.guides.getLivePage(inputs.id);

    if (!page) {
      throw Errors.PAGE_NOT_FOUND;
    }

    const values = {};

    if (!_.isUndefined(inputs.parentId)) {
      const { pages } = await sails.helpers.guides.getTree();

      if (!canMovePage(pages, page.id, inputs.parentId, page.spaceId)) {
        throw Errors.INVALID_PARENT;
      }

      values.parentId = inputs.parentId;
    }

    if (!_.isUndefined(inputs.labels)) {
      values.labels = normalizeLabels(inputs.labels);

      if (!values.labels) {
        throw Errors.INVALID_LABELS;
      }
    }

    const text = {};

    if (!_.isUndefined(inputs.title)) {
      text.title = normalizeTitle(inputs.title);

      if (!text.title) {
        throw Errors.INVALID_TITLE;
      }
    }

    if (!_.isUndefined(inputs.content)) {
      text.content = inputs.content;
    }

    const revision = planRevision(page, text, inputs.baseVersion);

    if (revision === 'conflict') {
      throw Errors.VERSION_CONFLICT;
    }

    const updatedPage = await GuidePage.qm.updateOne(
      { id: page.id, ...(revision && { version: page.version }) },
      { ...values, ...revision },
    );

    if (!updatedPage) {
      throw Errors.VERSION_CONFLICT;
    }

    if (revision) {
      await GuidePageVersion.qm.createOne({
        ..._.pick(revision, ['title', 'content']),
        number: revision.version,
        pageId: page.id,
        userId: currentUser.id,
      });

      await GuidePageLink.qm.replaceByPage(updatedPage);
    }

    // The pages it cites show its title, so a new text concerns them too.
    await sails.helpers.guides.broadcastChange(revision ? null : page.id, this.req);

    return {
      item: updatedPage,
    };
  },
};
