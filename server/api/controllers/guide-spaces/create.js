const { normalizeTitle } = require('../../../utils/guides');

const Errors = {
  INVALID_TITLE: {
    invalidTitle: 'Invalid title',
  },
};

module.exports = {
  inputs: {
    name: {
      type: 'string',
      maxLength: 1024,
      required: true,
    },
  },

  exits: {
    invalidTitle: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const name = normalizeTitle(inputs.name);

    if (!name) {
      throw Errors.INVALID_TITLE;
    }

    const space = await GuideSpace.qm.createOne({
      name,
      createdByUserId: currentUser.id,
    });

    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: space,
    };
  },
};
