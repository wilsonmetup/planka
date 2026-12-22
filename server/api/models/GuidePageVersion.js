// Text of a documentation page as published at a given version.

module.exports = {
  attributes: {
    number: {
      type: 'number',
      required: true,
    },
    title: {
      type: 'string',
      required: true,
    },
    content: {
      type: 'string',
      defaultsTo: '',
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

  tableName: 'guide_page_version',
};
