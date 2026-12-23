const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { expect } = require('chai');

const {
  isCommitHash,
  normalizeRepositoryPath,
  parseNumstat,
  parseRefs,
  readCommit,
  readCommits,
  readFilePatch,
  verifyRepository,
} = require('../../utils/git');

describe('utils/git', () => {
  let root;
  let hashes;

  const git = (...args) =>
    execFileSync('git', ['-C', root, '-c', 'user.name=Ada', '-c', 'user.email=a@b.it', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

  const write = (name, content) => fs.writeFileSync(path.join(root, name), content);

  const commit = (message) => {
    git('add', '-A');
    git('commit', '-q', '-m', message);
    return git('rev-parse', 'HEAD');
  };

  before(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'git-test-'));
    git('init', '-q', '-b', 'main');

    hashes = {};
    write('uno.txt', 'a\nb\nc\nd\ne\n');
    hashes.first = commit('primo\n\nCorpo del messaggio');
    git('mv', 'uno.txt', 'due è.txt');
    write('due è.txt', 'a\nb\nC\nd\ne\n');
    hashes.rename = commit('rinomina');
    git('checkout', '-q', '-b', 'ramo', hashes.first);
    write('ramo.txt', 'x\n');
    hashes.branch = commit('sul ramo');
    git('checkout', '-q', 'main');
    git('merge', '-q', '--no-ff', '-m', 'unione', 'ramo');
    hashes.merge = git('rev-parse', 'HEAD');
    write('lungo.txt', 'riga\n'.repeat(9000));
    write('binario.bin', Buffer.from([0, 1, 2, 0, 255]));
    hashes.long = commit('lungo');
    git('tag', 'v1');
    write('perso.txt', 'x\n');
    hashes.lost = commit('riscritto');
    git('reset', '-q', '--hard', hashes.long);
    write('ramo.txt', 'in sospeso\n');
    git('stash');
    hashes.stash = git('rev-parse', 'refs/stash');
  });

  after(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  describe('normalizeRepositoryPath', () => {
    it('accepts the working tree and its .git directory', () => {
      expect(normalizeRepositoryPath(' /srv/progetto/ ')).to.equal('/srv/progetto');
      expect(normalizeRepositoryPath('/srv/progetto/.git/')).to.equal('/srv/progetto');
      expect(normalizeRepositoryPath('/srv//altro/../progetto')).to.equal('/srv/progetto');
    });

    it('rejects relative paths, the root and control characters', () => {
      ['', 'progetto', '../x', '--upload-pack=x', '/', '/.git', '/srv/a\0b'].forEach((value) => {
        expect(normalizeRepositoryPath(value)).to.equal(null);
      });
    });
  });

  it('accepts only full commit hashes', () => {
    expect(isCommitHash('a'.repeat(40))).to.equal(true);
    ['a'.repeat(39), 'HEAD', '--all', `${'a'.repeat(40)}\n`, 'A'.repeat(40)].forEach((value) => {
      expect(isCommitHash(value)).to.equal(false);
    });
  });

  it('parses refs by kind and drops the remote HEAD', () => {
    expect(
      parseRefs(
        'HEAD -> refs/heads/main, tag: refs/tags/v1, refs/remotes/origin/HEAD, refs/remotes/origin/main, refs/heads/fix/x',
      ),
    ).to.deep.equal([
      { type: 'head', name: 'main' },
      { type: 'tag', name: 'v1' },
      { type: 'remote', name: 'origin/main' },
      { type: 'local', name: 'fix/x' },
    ]);
    expect(parseRefs('')).to.deep.equal([]);
  });

  it('parses renames and binary files', () => {
    expect(parseNumstat('1\t2\ta.txt\0-\t-\tb.bin\x003\t4\t\0old\0new\0')).to.deep.equal([
      { path: 'a.txt', oldPath: null, additions: 1, deletions: 2, isBinary: false },
      { path: 'b.bin', oldPath: null, additions: 0, deletions: 0, isBinary: true },
      { path: 'new', oldPath: 'old', additions: 3, deletions: 4, isBinary: false },
    ]);
  });

  it('recognizes only the top of a repository', async () => {
    expect(await verifyRepository(root)).to.equal(true);
    expect(await verifyRepository(os.tmpdir())).to.equal(false);
    expect(await verifyRepository('/does/not/exist')).to.equal(false);
  });

  it('lists the commits of every branch without the stash', async () => {
    const { commits, isTruncated } = await readCommits(root);
    const byHash = new Map(commits.map((item) => [item.hash, item]));

    expect(isTruncated).to.equal(false);
    expect([...byHash.keys()]).to.have.members([
      hashes.first,
      hashes.rename,
      hashes.branch,
      hashes.merge,
      hashes.long,
    ]);
    expect(byHash.get(hashes.merge).parents).to.deep.equal([hashes.rename, hashes.branch]);
    expect(byHash.get(hashes.long).refs).to.deep.equal([
      { type: 'head', name: 'main' },
      { type: 'tag', name: 'v1' },
    ]);
    expect(byHash.get(hashes.first)).to.include({ subject: 'primo', authorName: 'Ada' });
  });

  it('keeps commented commits that no branch reaches anymore', async () => {
    const { commits } = await readCommits(root, { extraHashes: [hashes.lost, 'f'.repeat(40)] });

    expect(commits.map(({ hash }) => hash)).to.include(hashes.lost);
    expect(commits).to.have.length(6);
  });

  it('says when the list is cut', async () => {
    const { commits, isTruncated } = await readCommits(root, { limit: 2 });

    expect(commits).to.have.length(2);
    expect(isTruncated).to.equal(true);
  });

  it('reads message and files of a commit', async () => {
    const first = await readCommit(root, hashes.first);
    expect(first).to.include({ subject: 'primo', body: 'Corpo del messaggio' });
    expect(first.files).to.have.length(1);

    const { files } = await readCommit(root, hashes.rename);
    expect(files).to.deep.equal([
      { path: 'due è.txt', oldPath: 'uno.txt', additions: 1, deletions: 1, isBinary: false },
    ]);
  });

  it('compares a merge with its first parent', async () => {
    const { files } = await readCommit(root, hashes.merge);
    expect(files.map((file) => file.path)).to.deep.equal(['ramo.txt']);
  });

  it('returns null for an unknown commit', async () => {
    expect(await readCommit(root, 'f'.repeat(40))).to.equal(null);
  });

  it('reads the patch of a renamed file as a change', async () => {
    const { patch, isTruncated } = await readFilePatch(root, hashes.rename, {
      path: 'due è.txt',
      oldPath: 'uno.txt',
    });

    expect(isTruncated).to.equal(false);
    expect(patch).to.include('\n-c\n+C\n');
    expect(patch).to.not.include('\n+a\n');
  });

  it('cuts a very long patch at a whole line', async () => {
    const { patch, isTruncated } = await readFilePatch(root, hashes.long, { path: 'lungo.txt' });

    expect(isTruncated).to.equal(true);
    expect(patch.split('\n').length).to.be.at.most(5000);
    expect(patch.endsWith('+riga')).to.equal(true);
  });

  it('does not run programs configured by the repository', async () => {
    const mark = path.join(root, 'eseguito');
    git('config', 'diff.external', `touch ${mark}`);
    git('config', 'core.pager', `touch ${mark}`);

    const { patch } = await readFilePatch(root, hashes.merge, { path: 'ramo.txt' });

    expect(patch).to.include('+x');
    expect(fs.existsSync(mark)).to.equal(false);
  });
});
