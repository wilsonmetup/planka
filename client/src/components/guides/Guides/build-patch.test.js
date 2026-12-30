import buildPatch from './build-patch';
import parsePatch from '../../common/SplitDiff/parse-patch';

const changed = (older, newer) =>
  parsePatch(buildPatch(older, newer).patch)
    .filter(({ hunk, left, right }) => !hunk && (left || right).isChanged)
    .map(({ left, right }) => [left && left.text, right && right.text]);

describe('buildPatch', () => {
  test('shows removed and added lines', () => {
    expect(changed('uno\ndue\ntre', 'uno\nDUE\ntre\nquattro')).toEqual([
      ['due', 'DUE'],
      [null, 'quattro'],
    ]);
  });

  test('handles an empty side', () => {
    expect(changed('', 'uno')).toEqual([[null, 'uno']]);
    expect(changed('uno', '')).toEqual([['uno', null]]);
  });

  test('keeps lines that look like headers of a patch', () => {
    expect(changed('--- a\n@@ -1 +1 @@', '+++ b\n@@ -1 +1 @@')).toEqual([['--- a', '+++ b']]);
  });

  test('ignores line endings and the blank lines at the end', () => {
    expect(buildPatch('uno\r\ndue\r\n\r\n', 'uno\ndue')).toEqual({
      patch: '',
      isTruncated: false,
      isTooDifferent: false,
    });
  });

  test('shortens the embedded images, telling them apart', () => {
    const image = (data) => `![x](data:image/png;base64,${data})`;

    expect(buildPatch(image('AAAA'), image('AAAA')).patch).toBe('');
    expect(changed(image('AAAA'), image('BBBB'))).toEqual([
      ['![x](immagine incorporata 1)', '![x](immagine incorporata 2)'],
    ]);
  });

  test('limits the number of lines', () => {
    const result = buildPatch('', 'riga\n'.repeat(10000));

    expect(result.isTruncated).toBe(true);
    expect(parsePatch(result.patch).length).toBeLessThanOrEqual(3000);
  });

  test('gives up on huge texts with the same lines in another order', () => {
    const lines = Array.from({ length: 100000 }, (_, index) => `riga ${index}`);
    const shuffled = lines.map((_, index) => lines[(index * 7919) % lines.length]);
    const start = process.cpuUsage();

    expect(buildPatch(lines.join('\n'), shuffled.join('\n'))).toEqual({
      patch: '',
      isTruncated: false,
      isTooDifferent: true,
    });
    expect(process.cpuUsage(start).user / 1000).toBeLessThan(5000);
  });
});
