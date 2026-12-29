const { idInput } = require('../../../utils/inputs');

const Errors = {
  VERSION_NOT_FOUND: {
    versionNotFound: 'Version not found',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    number: {
      type: 'number',
      isInteger: true,
      required: true,
    },
  },

  exits: {
    versionNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const page = await sails.helpers.guides.getLivePage(inputs.id);
    const version =
      page && (await GuidePageVersion.qm.getOneByPageIdAndNumber(page.id, inputs.number));

    if (!version) {
      throw Errors.VERSION_NOT_FOUND;
    }

    return {
      item: version,
    };
  },
};
