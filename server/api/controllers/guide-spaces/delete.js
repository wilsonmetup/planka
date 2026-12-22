const { idInput } = require('../../../utils/inputs');

const Errors = {
  SPACE_NOT_FOUND: {
    spaceNotFound: 'Space not found',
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
    spaceNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const space = await GuideSpace.qm.deleteOne(inputs.id);

    if (!space) {
      throw Errors.SPACE_NOT_FOUND;
    }

    const pages = await GuidePage.qm.getAll();

    await sails.helpers.guides.deletePages(
      pages.filter(({ spaceId }) => `${spaceId}` === `${space.id}`).map(({ id }) => id),
    );

    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: space,
    };
  },
};
