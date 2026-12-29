const { idInput } = require('../../../utils/inputs');

const Errors = {
  ATTACHMENT_NOT_FOUND: {
    attachmentNotFound: 'Attachment not found',
  },
};

module.exports = {
  inputs: {
    id: {
      ...idInput,
      required: true,
    },
  },

  exits: {
    attachmentNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const attachment = await GuideAttachment.qm.getOneById(inputs.id);

    if (!attachment || !(await sails.helpers.guides.getLivePage(attachment.pageId))) {
      throw Errors.ATTACHMENT_NOT_FOUND;
    }

    await GuideAttachment.qm.deleteOne(attachment.id);

    await sails.helpers.guides.deleteAttachmentFiles([attachment.id]);
    await sails.helpers.guides.broadcastChange(attachment.pageId, this.req);

    return {
      item: sails.helpers.guides.presentAttachment(attachment),
    };
  },
};
