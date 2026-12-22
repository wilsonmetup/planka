module.exports = {
  inputs: {
    ids: {
      type: 'json',
      required: true,
    },
  },

  async fn({ ids }) {
    if (ids.length === 0) {
      return;
    }

    await GuidePageCard.qm.deleteByPageIds(ids);
    await GuideComment.qm.deleteByPageIds(ids);
    await GuidePageVersion.qm.deleteByPageIds(ids);
    await GuidePage.qm.deleteByIds(ids);
  },
};
