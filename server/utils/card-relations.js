// Pure rules of the related cards; see Obsidian: enviromentclaude-planka-card-correlate.

const buildQueryParts = require('./build-query-parts');

const MAX_ID = 9223372036854775807n;
const LINK_REGEX = /\/cards\/(\d+)\/?(?:[?#].*)?$/;
const NUMBER_REGEX = /^\d+$/;

const toId = (digits) => (BigInt(digits) <= MAX_ID ? digits : null);

const orderPair = (cardId, otherCardId) => {
  const difference = BigInt(cardId) - BigInt(otherCardId);

  if (difference === 0n) {
    return null;
  }

  return difference < 0n
    ? { firstCardId: cardId, secondCardId: otherCardId }
    : { firstCardId: otherCardId, secondCardId: cardId };
};

const getOtherCardId = ({ firstCardId, secondCardId }, cardId) =>
  firstCardId === cardId ? secondCardId : firstCardId;

const parseSearch = (search) => {
  const value = search.trim();
  const link = value.match(LINK_REGEX);

  if (link) {
    return { id: toId(link[1]), parts: [] };
  }

  return {
    id: NUMBER_REGEX.test(value) ? toId(value) : null,
    parts: buildQueryParts(value),
  };
};

module.exports = {
  orderPair,
  getOtherCardId,
  parseSearch,
};
