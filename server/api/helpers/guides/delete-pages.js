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

    const attachments = await GuideAttachment.qm.deleteByPageIds(ids);
    await GuidePageCard.qm.deleteByPageIds(ids);
    await GuideComment.qm.deleteByPageIds(ids);
    await GuidePageVersion.qm.deleteByPageIds(ids);
    await GuidePage.qm.deleteByIds(ids);

    await sails.helpers.guides.deleteAttachmentFiles(attachments.map(({ id }) => id));
  },
};
