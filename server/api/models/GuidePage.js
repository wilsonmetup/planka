// Page of the shared documentation; its past texts are in GuidePageVersion.

module.exports = {
  attributes: {
    title: {
      type: 'string',
      required: true,
    },
    content: {
      type: 'string',
      defaultsTo: '',
    },
    version: {
      type: 'number',
      defaultsTo: 1,
    },
    labels: {
      type: 'json',
      defaultsTo: [],
    },
    spaceId: {
      type: 'string',
      required: true,
      columnName: 'space_id',
    },
    parentId: {
      type: 'string',
      allowNull: true,
      columnName: 'parent_id',
    },
  },

  tableName: 'guide_page',
};
