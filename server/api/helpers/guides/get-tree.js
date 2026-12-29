// Spaces and pages without their texts, split between what is visible and what is in the trash.

const { splitTrash } = require('../../../utils/guides');

module.exports = {
  async fn() {
    const spaces = await GuideSpace.qm.getAll();
    const allPages = await GuidePage.qm.getAll();

    return {
      ...splitTrash(spaces, allPages),
      allPages,
    };
  },
};
