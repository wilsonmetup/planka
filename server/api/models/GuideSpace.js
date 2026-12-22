// Space of the shared documentation: a named tree of pages.

module.exports = {
  attributes: {
    name: {
      type: 'string',
      required: true,
    },
    createdByUserId: {
      type: 'string',
      allowNull: true,
      columnName: 'created_by_user_id',
    },
  },

  tableName: 'guide_space',
};
