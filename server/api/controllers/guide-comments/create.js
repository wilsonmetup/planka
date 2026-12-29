const { idInput } = require('../../../utils/inputs');

const Errors = {
  PAGE_NOT_FOUND: {
    pageNotFound: 'Page not found',
  },
  INVALID_TEXT: {
    invalidText: 'Invalid text',
  },
};

module.exports = {
  inputs: {
    pageId: {
      ...idInput,
      required: true,
    },
    text: {
      type: 'string',
      maxLength: 10000,
      required: true,
    },
  },

  exits: {
    pageNotFound: {
      responseType: 'notFound',
    },
    invalidText: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const text = inputs.text.trim();

    if (!text) {
      throw Errors.INVALID_TEXT;
    }

    const page = await sails.helpers.guides.getLivePage(inputs.pageId);

    if (!page) {
      throw Errors.PAGE_NOT_FOUND;
    }

    const comment = await GuideComment.qm.createOne({
      text,
      pageId: page.id,
      userId: currentUser.id,
    });

    await sails.helpers.guides.broadcastChange(page.id, this.req);

    return {
      item: comment,
    };
  },
};
