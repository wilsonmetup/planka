import { parsePatch } from './parse-patch';

const PATCH = `diff --git a/a.py b/a.py
index 1..2 100644
--- a/a.py
+++ b/a.py
@@ -10,4 +10,5 @@ def f():
 uno
-due
--- tre
+DUE
+++ TRE
+quattro
 cinque
\\ No newline at end of file`;

describe('parsePatch', () => {
  const rows = parsePatch(PATCH);

  test('starts from the first hunk', () => {
    expect(rows[0]).toEqual({ hunk: '@@ -10,4 +10,5 @@ def f():' });
    expect(rows).toHaveLength(6);
  });

  test('pairs removed and added lines', () => {
    expect(rows[2]).toEqual({
      left: { number: 11, text: 'due', isChanged: true },
      right: { number: 11, text: 'DUE', isChanged: true },
    });
    expect(rows[3].left).toEqual({ number: 12, text: '-- tre', isChanged: true });
    expect(rows[3].right).toEqual({ number: 12, text: '++ TRE', isChanged: true });
    expect(rows[4].left).toBeNull();
    expect(rows[4].right.text).toBe('quattro');
  });

  test('numbers the two sides separately after a change', () => {
    expect(rows[5].left).toEqual({ number: 13, text: 'cinque', isChanged: false });
    expect(rows[5].right).toEqual({ number: 14, text: 'cinque', isChanged: false });
  });

  test('is empty without hunks', () => {
    expect(parsePatch('Binary files a/x and b/x differ')).toEqual([]);
    expect(parsePatch('')).toEqual([]);
  });
});
