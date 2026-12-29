const { idInput } = require('../../../utils/inputs');

const Errors = {
  PAGE_NOT_FOUND: {
    pageNotFound: 'Page not found',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    pageNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const page = await sails.helpers.guides.getLivePage(inputs.id);

    if (!page) {
      throw Errors.PAGE_NOT_FOUND;
    }

    await GuidePage.qm.updateOne(page.id, {
      deletedAt: new Date().toISOString(),
      deletedByUserId: currentUser.id,
    });

    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: page,
    };
  },
};
