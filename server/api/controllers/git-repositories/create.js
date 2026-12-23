const path = require('path');

const { normalizeRepositoryPath, verifyRepository } = require('../../../utils/git');

const Errors = {
  INVALID_PATH: {
    invalidPath: 'Invalid path',
  },
  REPOSITORY_NOT_READABLE: {
    repositoryNotReadable: 'Repository not readable',
  },
  REPOSITORY_ALREADY_ADDED: {
    repositoryAlreadyAdded: 'Repository already added',
  },
};

module.exports = {
  inputs: {
    path: {
      type: 'string',
      maxLength: 1024,
      required: true,
    },
  },

  exits: {
    invalidPath: {
      responseType: 'unprocessableEntity',
    },
    repositoryNotReadable: {
      responseType: 'unprocessableEntity',
    },
    repositoryAlreadyAdded: {
      responseType: 'conflict',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const repositoryPath = normalizeRepositoryPath(inputs.path);

    if (!repositoryPath) {
      throw Errors.INVALID_PATH;
    }

    if (await GitRepository.qm.getOneByPath(repositoryPath)) {
      throw Errors.REPOSITORY_ALREADY_ADDED;
    }

    if (!(await verifyRepository(repositoryPath))) {
      throw Errors.REPOSITORY_NOT_READABLE;
    }

    const repository = await GitRepository.qm
      .createOne({
        name: path.posix.basename(repositoryPath),
        path: repositoryPath,
        createdByUserId: currentUser.id,
      })
      .intercept('E_UNIQUE', () => Errors.REPOSITORY_ALREADY_ADDED);

    await sails.helpers.git.broadcastChange(repository.id, this.req);

    return {
      item: repository,
    };
  },
};
