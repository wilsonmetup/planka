const { expect } = require('chai');

const { orderPair, getOtherCardId, parseSearch } = require('../../utils/card-relations');

describe('utils/card-relations', () => {
  describe('orderPair', () => {
    it('gives the same pair whichever card the link starts from', () => {
      const expected = { firstCardId: '1934910335446156342', secondCardId: '1939929161111962782' };

      expect(orderPair('1939929161111962782', '1934910335446156342')).to.deep.equal(expected);
      expect(orderPair('1934910335446156342', '1939929161111962782')).to.deep.equal(expected);
    });

    it('compares ids as integers, without losing digits', () => {
      expect(orderPair('10', '9')).to.deep.equal({ firstCardId: '9', secondCardId: '10' });
      expect(orderPair('1939929161111962783', '1939929161111962782')).to.deep.equal({
        firstCardId: '1939929161111962782',
        secondCardId: '1939929161111962783',
      });
    });

    it('rejects a card related to itself', () => {
      expect(orderPair('5', '5')).to.equal(null);
    });
  });

  describe('getOtherCardId', () => {
    const relation = { firstCardId: '9', secondCardId: '10' };

    it('returns the opposite side', () => {
      expect(getOtherCardId(relation, '9')).to.equal('10');
      expect(getOtherCardId(relation, '10')).to.equal('9');
    });
  });

  describe('parseSearch', () => {
    it('takes the card id from a pasted link', () => {
      [
        'https://staging.plank.it/cards/1934910335446156342',
        '/cards/1934910335446156342/?a=1#b',
      ].forEach((link) => {
        expect(parseSearch(link)).to.deep.equal({ id: '1934910335446156342', parts: [] });
      });
    });

    it('splits a title into lowercase words', () => {
      expect(parseSearch('  Ottimizza  WORKER ')).to.deep.equal({
        id: null,
        parts: ['ottimizza', 'worker'],
      });
    });

    it('looks for a bare number both as id and in the titles', () => {
      expect(parseSearch('2026')).to.deep.equal({ id: '2026', parts: ['2026'] });
    });

    it('ignores numbers that do not fit a database id', () => {
      expect(parseSearch('99999999999999999999')).to.deep.equal({
        id: null,
        parts: ['99999999999999999999'],
      });
      expect(parseSearch('/cards/99999999999999999999')).to.deep.equal({ id: null, parts: [] });
    });

    it('finds nothing to search in an empty text', () => {
      expect(parseSearch('   ')).to.deep.equal({ id: null, parts: [] });
    });
  });
});
