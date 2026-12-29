// Empties the trash of the guides: once at startup, then every day.

const { buildPurgeDate } = require('../../../utils/guides');

const INTERVAL = 24 * 60 * 60 * 1000;

module.exports = function defineGuideTrashHook(sails) {
  const purgeExpired = async () => {
    try {
      const { trashedSpaces, trashedPages } = await sails.helpers.guides.getTree();
      const isExpired = ({ deletedAt }) => buildPurgeDate(deletedAt) <= new Date();

      const items = [
        ...trashedSpaces.filter(isExpired).map(({ id }) => ({ id, type: 'space' })),
        ...trashedPages.filter(isExpired).map(({ id }) => ({ id, type: 'page' })),
      ];

      // eslint-disable-next-line no-restricted-syntax
      for (const { type, id } of items) {
        // eslint-disable-next-line no-await-in-loop
        await sails.helpers.guides.purgeTrashItem(type, id);
      }

      if (items.length > 0) {
        sails.log.info(`Guide trash: ${items.length} expired items deleted`);
        await sails.helpers.guides.broadcastChange(null);
      }
    } catch (error) {
      sails.log.error(error);
    }
  };

  return {
    async initialize() {
      sails.log.info('Initializing custom hook (`guide-trash`)');

      sails.after('lifted', () => {
        purgeExpired();
        setInterval(purgeExpired, INTERVAL);
      });
    },
  };
};
