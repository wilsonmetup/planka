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
    const { currentUser } = this.req;

    const space = await GuideSpace.qm.updateOne(
      { id: inputs.id, deletedAt: null },
      { deletedAt: new Date().toISOString(), deletedByUserId: currentUser.id },
    );

    if (!space) {
      throw Errors.SPACE_NOT_FOUND;
    }

    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: space,
    };
  },
};
