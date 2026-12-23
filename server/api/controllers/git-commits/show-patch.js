const { isCommitHash, readCommit, readFilePatch } = require('../../../utils/git');
const { idInput } = require('../../../utils/inputs');

const Errors = {
  FILE_NOT_FOUND: {
    fileNotFound: 'File not found',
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
    path: {
      type: 'string',
      maxLength: 4096,
      required: true,
    },
  },

  exits: {
    fileNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const repository = await GitRepository.qm.getOneById(inputs.id);
    const commit = repository && (await readCommit(repository.path, inputs.hash));
    const file = commit && commit.files.find(({ path }) => path === inputs.path);

    if (!file) {
      throw Errors.FILE_NOT_FOUND;
    }

    return {
      item: await readFilePatch(repository.path, commit.hash, file),
    };
  },
};
