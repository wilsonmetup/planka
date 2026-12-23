const { isCommitHash, readCommit } = require('../../../utils/git');
const { idInput } = require('../../../utils/inputs');

const Errors = {
  COMMIT_NOT_FOUND: {
    commitNotFound: 'Commit not found',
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
  },

  exits: {
    commitNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    const repository = await GitRepository.qm.getOneById(inputs.id);
    const commit = repository && (await readCommit(repository.path, inputs.hash));

    if (!commit) {
      throw Errors.COMMIT_NOT_FOUND;
    }

    const comments = await GitComment.qm.getByCommit(repository.id, commit.hash);
    const userIds = _.uniq(_.compact(_.map(comments, 'userId')));
    const users = userIds.length > 0 ? await User.qm.getByIds(userIds) : [];

    return {
      item: commit,
      included: {
        comments,
        users: sails.helpers.users
          .presentMany(users, currentUser)
          .map((user) => _.pick(user, ['id', 'name', 'avatar'])),
      },
    };
  },
};
