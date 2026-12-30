// The page row is locked: of two close publications, only the latest one decides the links.

const { extractPageIds } = require('../../../../utils/guides');

const replaceByPage = ({ id, version, content }) =>
  sails.getDatastore().transaction(async (db) => {
    const { rowCount } = await sails
      .sendNativeQuery('SELECT NULL FROM guide_page WHERE id = $1 AND version = $2 FOR UPDATE', [
        id,
        version,
      ])
      .usingConnection(db);

    if (rowCount === 0) {
      return;
    }

    await GuidePageLink.destroy({ pageId: id }).usingConnection(db);

    await sails
      .sendNativeQuery(
        `INSERT INTO guide_page_link (page_id, linked_page_id, created_at)
        SELECT $1::bigint, id, now()
        FROM guide_page
        WHERE id <> $1::bigint AND id::text = ANY($2::text[])`,
        [id, extractPageIds(content)],
      )
      .usingConnection(db);
  });

const getByLinkedPageId = (linkedPageId) => GuidePageLink.find({ linkedPageId });

const deleteByPageIds = (pageIds) =>
  GuidePageLink.destroy({ or: [{ pageId: pageIds }, { linkedPageId: pageIds }] });

module.exports = {
  replaceByPage,
  getByLinkedPageId,
  deleteByPageIds,
};
