const { idInput } = require('../../../utils/inputs');

const Errors = {
  PAGE_NOT_FOUND: {
    pageNotFound: 'Page not found',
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
    pageNotFound: {
      responseType: 'notFound',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const page = await sails.helpers.guides.getLivePage(inputs.id);

    if (!page) {
      throw Errors.PAGE_NOT_FOUND;
    }

    const versions = await GuidePageVersion.qm.getByPageId(page.id);
    const comments = await GuideComment.qm.getByPageId(page.id);
    const attachments = await GuideAttachment.qm.getByPageId(page.id);
    const pageCards = await GuidePageCard.qm.getByPageId(page.id);

    const cards = await sails.helpers.guides.getVisibleCards(
      pageCards.map(({ cardId }) => cardId),
      currentUser,
    );

    const { spaces, pages } = await sails.helpers.guides.getTree();
    const citingIds = new Set(_.map(await GuidePageLink.qm.getByLinkedPageId(page.id), 'pageId'));

    const citedBy = pages
      .filter(({ id }) => citingIds.has(id))
      .map(({ id, title, spaceId }) => ({
        id,
        title,
        spaceName: spaces.find((space) => space.id === spaceId).name,
      }));

    const userIds = _.uniq(_.compact(_.map([...versions, ...comments], 'userId')));
    const users = userIds.length > 0 ? await User.qm.getByIds(userIds) : [];

    return {
      item: page,
      included: {
        cards,
        citedBy,
        comments,
        attachments: attachments.map((attachment) =>
          sails.helpers.guides.presentAttachment(attachment),
        ),
        versions: versions.map((version) => _.omit(version, 'content')),
        users: sails.helpers.users
          .presentMany(users, currentUser)
          .map((user) => _.pick(user, ['id', 'name', 'avatar'])),
      },
    };
  },
};
