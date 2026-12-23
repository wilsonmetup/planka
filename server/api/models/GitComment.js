// Markdown comment on a commit.

module.exports = {
  attributes: {
    text: {
      type: 'string',
      required: true,
    },
    commitHash: {
      type: 'string',
      required: true,
      columnName: 'commit_hash',
    },
    repositoryId: {
      type: 'string',
      required: true,
      columnName: 'repository_id',
    },
    userId: {
      type: 'string',
      allowNull: true,
      columnName: 'user_id',
    },
  },

  tableName: 'git_comment',
};
