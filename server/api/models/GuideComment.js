// Comment on a documentation page.

module.exports = {
  attributes: {
    text: {
      type: 'string',
      required: true,
    },
    pageId: {
      type: 'string',
      required: true,
      columnName: 'page_id',
    },
    userId: {
      type: 'string',
      allowNull: true,
      columnName: 'user_id',
    },
  },

  tableName: 'guide_comment',
};
