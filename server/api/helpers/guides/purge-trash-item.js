// Deletes for good a trashed page with its descendants, or a trashed space with all its pages.

const { collectTrashedPageIds } = require('../../../utils/guides');

module.exports = {
  inputs: {
    type: {
      type: 'string',
      isIn: ['page', 'space'],
      required: true,
    },
    id: {
      type: 'string',
      required: true,
    },
  },

  async fn({ type, id }) {
    const { allPages } = await sails.helpers.guides.getTree();

    if (type === 'space') {
      await GuideSpace.qm.deleteOne(id);
    }

    await sails.helpers.guides.deletePages(
      type === 'space'
        ? allPages.filter(({ spaceId }) => spaceId === id).map((page) => page.id)
        : collectTrashedPageIds(allPages, id),
    );
  },
};
