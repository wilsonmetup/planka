const { idInput } = require('../../../utils/inputs');
const { collectSubtreeIds } = require('../../../utils/document-tree');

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
    const page = await GuidePage.qm.getOneById(inputs.id);

    if (!page) {
      throw Errors.PAGE_NOT_FOUND;
    }

    await sails.helpers.guides.deletePages(collectSubtreeIds(await GuidePage.qm.getAll(), page.id));

    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: page,
    };
  },
};
