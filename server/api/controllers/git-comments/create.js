const { isCommitHash, readCommit } = require('../../../utils/git');
const { idInput } = require('../../../utils/inputs');

const Errors = {
  COMMIT_NOT_FOUND: {
    commitNotFound: 'Commit not found',
  },
  INVALID_TEXT: {
    invalidText: 'Invalid text',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
    hash: {
      type: 'string',
      custom: isCommitHash,
      required: true,
    },
    text: {
      type: 'string',
      maxLength: 20000,
      required: true,
    },
  },

  exits: {
    commitNotFound: {
      responseType: 'notFound',
    },
    invalidText: {
      responseType: 'unprocessableEntity',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    if (!inputs.text.trim()) {
      throw Errors.INVALID_TEXT;
    }

    const repository = await GitRepository.qm.getOneById(inputs.id);
    const commit = repository && (await readCommit(repository.path, inputs.hash));

    if (!commit) {
      throw Errors.COMMIT_NOT_FOUND;
    }

    const comment = await GitComment.qm.createOne({
      text: inputs.text.trimEnd(),
      commitHash: commit.hash,
      repositoryId: repository.id,
      userId: currentUser.id,
    });

    await sails.helpers.git.broadcastChange(repository.id, this.req);

    return {
      item: comment,
    };
  },
};
