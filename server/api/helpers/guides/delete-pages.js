const { extractImageDirs } = require('../../../utils/guides');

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

    const imageDirs = new Set();

    // eslint-disable-next-line no-restricted-syntax
    for (const id of ids) {
      // eslint-disable-next-line no-await-in-loop
      const versions = await GuidePageVersion.qm.getByPageId(id);
      extractImageDirs(_.map(versions, 'content')).forEach((dir) => imageDirs.add(dir));
    }

    const attachments = await GuideAttachment.qm.deleteByPageIds(ids);
    await GuidePageCard.qm.deleteByPageIds(ids);
    await GuidePageLink.qm.deleteByPageIds(ids);
    await GuideComment.qm.deleteByPageIds(ids);
    await GuidePageVersion.qm.deleteByPageIds(ids);
    await GuidePage.qm.deleteByIds(ids);

    await sails.helpers.guides.deleteAttachmentFiles(attachments.map(({ id }) => id));
    await sails.helpers.guides.deleteUnusedImages([...imageDirs]);
  },
};
