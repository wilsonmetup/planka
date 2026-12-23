const { idInput } = require('../../../utils/inputs');

const Errors = {
  REPOSITORY_NOT_FOUND: {
    repositoryNotFound: 'Repository not found',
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
    repositoryNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const repository = await GitRepository.qm.deleteOne(inputs.id);

    if (!repository) {
      throw Errors.REPOSITORY_NOT_FOUND;
    }

    await GitComment.qm.deleteByRepositoryId(repository.id);
    await sails.helpers.git.broadcastChange(repository.id, this.req);

    return {
      item: repository,
    };
  },
};
