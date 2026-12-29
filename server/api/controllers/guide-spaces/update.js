const { idInput } = require('../../../utils/inputs');
const { normalizeTitle } = require('../../../utils/guides');

const Errors = {
  SPACE_NOT_FOUND: {
    spaceNotFound: 'Space not found',
  },
  INVALID_TITLE: {
    invalidTitle: 'Invalid title',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    name: {
      type: 'string',
      maxLength: 1024,
      required: true,
    },
  },

  exits: {
    spaceNotFound: {
      responseType: 'notFound',
    },
    invalidTitle: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const name = normalizeTitle(inputs.name);

    if (!name) {
      throw Errors.INVALID_TITLE;
    }

    const space = await GuideSpace.qm.updateOne({ id: inputs.id, deletedAt: null }, { name });

    if (!space) {
      throw Errors.SPACE_NOT_FOUND;
    }

    await sails.helpers.guides.broadcastChange(null, this.req);

    return {
      item: space,
    };
  },
};
