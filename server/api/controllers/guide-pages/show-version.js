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
    const version = await GuidePageVersion.qm.getOneByPageIdAndNumber(inputs.id, inputs.number);

    if (!version) {
      throw Errors.VERSION_NOT_FOUND;
    }

    return {
      item: version,
    };
  },
};
