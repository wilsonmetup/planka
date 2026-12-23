// Repository shown in the "Git" section, identified by its path on the server.

module.exports = {
  attributes: {
    name: {
      type: 'string',
      required: true,
    },
    path: {
      type: 'string',
      required: true,
    },
    createdByUserId: {
      type: 'string',
      allowNull: true,
      columnName: 'created_by_user_id',
    },
  },

  tableName: 'git_repository',
};
