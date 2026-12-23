const { readCommits } = require('../../../utils/git');
const { idInput } = require('../../../utils/inputs');

const Errors = {
  REPOSITORY_NOT_FOUND: {
    repositoryNotFound: 'Repository not found',
  },
  REPOSITORY_NOT_READABLE: {
    repositoryNotReadable: 'Repository not readable',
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
    repositoryNotReadable: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const repository = await GitRepository.qm.getOneById(inputs.id);

    if (!repository) {
      throw Errors.REPOSITORY_NOT_FOUND;
    }

    const commentCounts = _.countBy(await GitComment.qm.getHashesByRepositoryId(repository.id));

    let result;
    try {
      result = await readCommits(repository.path, { extraHashes: Object.keys(commentCounts) });
    } catch (error) {
      sails.log.warn(`Git repository ${repository.id} not readable: ${error.message}`);
      throw Errors.REPOSITORY_NOT_READABLE;
    }

    return {
      items: result.commits,
      included: {
        commentCounts,
        isTruncated: result.isTruncated,
      },
    };
  },
};
