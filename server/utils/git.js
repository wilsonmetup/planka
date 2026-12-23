// Read-only access to git repositories mounted in the container ("Git" section).
// Programs named in a repository's own config are never run, and paths are never patterns.

const path = require('path');
const { execFile } = require('child_process');

const COMMIT_HASH_REGEX = /^[0-9a-f]{40}(?![\s\S])/;
const FIELD_SEPARATOR = '\x1f';
const MAX_COMMITS = 5000;
const MAX_PATCH_LINES = 5000;
const MAX_OUTPUT_SIZE = 16 * 1024 * 1024;
const TIMEOUT = 15000;

const DIFF_ARGS = [
  '--format=',
  '--diff-merges=first-parent',
  '--find-renames',
  '--no-ext-diff',
  '--no-textconv',
  '--no-color',
];

const runGit = (repositoryPath, args) =>
  new Promise((resolve, reject) => {
    execFile(
      'git',
      [
        `--git-dir=${path.posix.join(repositoryPath, '.git')}`,
        '--no-pager',
        '-c',
        'core.fsmonitor=false',
        '-c',
        'log.showSignature=false',
        ...args,
      ],
      {
        cwd: '/',
        env: {
          PATH: process.env.PATH,
          HOME: '/nonexistent',
          LC_ALL: 'C.UTF-8',
          GIT_CONFIG_NOSYSTEM: '1',
          GIT_LITERAL_PATHSPECS: '1',
          GIT_NO_LAZY_FETCH: '1',
          GIT_OPTIONAL_LOCKS: '0',
          GIT_TERMINAL_PROMPT: '0',
        },
        maxBuffer: MAX_OUTPUT_SIZE,
        timeout: TIMEOUT,
      },
      (error, stdout) => {
        if (error && error.code !== 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
          reject(error);
          return;
        }

        resolve({ stdout, isCut: !!error });
      },
    );
  });

const isCommitHash = (value) => COMMIT_HASH_REGEX.test(value);

const normalizeRepositoryPath = (value) => {
  const trimmed = value.trim();

  // eslint-disable-next-line no-control-regex
  if (!trimmed.startsWith('/') || /[\x00-\x1f]/.test(trimmed)) {
    return null;
  }

  const normalized = path.posix
    .normalize(trimmed)
    .replace(/\/+$/, '')
    .replace(/\/\.git$/, '');

  return normalized || null;
};

const parseRefs = (value) =>
  value
    .split(', ')
    .filter(Boolean)
    .map((ref) => {
      if (ref.startsWith('HEAD -> refs/heads/')) {
        return { type: 'head', name: ref.slice('HEAD -> refs/heads/'.length) };
      }
      if (ref.startsWith('tag: refs/tags/')) {
        return { type: 'tag', name: ref.slice('tag: refs/tags/'.length) };
      }
      if (ref.startsWith('refs/remotes/') && !ref.endsWith('/HEAD')) {
        return { type: 'remote', name: ref.slice('refs/remotes/'.length) };
      }
      if (ref.startsWith('refs/heads/')) {
        return { type: 'local', name: ref.slice('refs/heads/'.length) };
      }
      return null;
    })
    .filter(Boolean);

const parseNumstat = (value) => {
  const tokens = value.split('\0');
  const files = [];

  for (let index = 0; index < tokens.length; index += 1) {
    const match = tokens[index].match(/^\n?(\d+|-)\t(\d+|-)\t([\s\S]*)$/);

    if (match) {
      const [, additions, deletions, name] = match;
      const isBinary = additions === '-';

      files.push({
        path: name || tokens[index + 2],
        oldPath: name ? null : tokens[index + 1],
        additions: isBinary ? 0 : Number(additions),
        deletions: isBinary ? 0 : Number(deletions),
        isBinary,
      });

      if (!name) {
        index += 2;
      }
    }
  }

  return files;
};

const parseCommit = (line) => {
  const [hash, parents, authorName, authoredAt, refs, ...rest] = line.split(FIELD_SEPARATOR);

  return {
    hash,
    parents: parents.split(' ').filter(Boolean),
    authorName,
    authoredAt: new Date(Number(authoredAt) * 1000).toISOString(),
    refs: parseRefs(refs),
    subject: rest.join(FIELD_SEPARATOR),
  };
};

const COMMIT_FORMAT = '--format=%H%x1f%P%x1f%an%x1f%at%x1f%D%x1f%s';

const verifyRepository = (repositoryPath) =>
  runGit(repositoryPath, ['rev-parse', '--git-dir']).then(
    () => true,
    () => false,
  );

// Commented commits stay listed even after a rebase drops them from every branch.
const readCommits = async (repositoryPath, { limit = MAX_COMMITS, extraHashes = [] } = {}) => {
  const { stdout } = await runGit(repositoryPath, [
    'log',
    '--ignore-missing',
    '--exclude=refs/stash',
    '--all',
    '--date-order',
    '--decorate=full',
    `--max-count=${limit + 1}`,
    COMMIT_FORMAT,
    ...extraHashes.filter(isCommitHash),
    '--',
  ]);

  const commits = stdout.split('\n').filter(Boolean).map(parseCommit);

  return {
    commits: commits.slice(0, limit),
    isTruncated: commits.length > limit,
  };
};

const readCommit = async (repositoryPath, hash) => {
  try {
    await runGit(repositoryPath, ['cat-file', '-e', `${hash}^{commit}`]);
  } catch {
    return null;
  }

  const [summary, body, numstat] = await Promise.all([
    runGit(repositoryPath, ['show', '-s', '--decorate=full', COMMIT_FORMAT, hash, '--']),
    runGit(repositoryPath, ['show', '-s', '--format=%b', hash, '--']),
    runGit(repositoryPath, ['show', ...DIFF_ARGS, '--numstat', '-z', hash, '--']),
  ]);

  return {
    ...parseCommit(summary.stdout.replace(/\n$/, '')),
    body: body.stdout.trim(),
    files: parseNumstat(numstat.stdout),
  };
};

const readFilePatch = async (repositoryPath, hash, file) => {
  const { stdout, isCut } = await runGit(repositoryPath, [
    'show',
    ...DIFF_ARGS,
    '--patch',
    hash,
    '--',
    ...(file.oldPath ? [file.oldPath] : []),
    file.path,
  ]);

  const lines = stdout.replace(/^\n/, '').split('\n');
  lines.pop();

  return {
    patch: lines.slice(0, MAX_PATCH_LINES).join('\n'),
    isTruncated: isCut || lines.length > MAX_PATCH_LINES,
  };
};

module.exports = {
  isCommitHash,
  normalizeRepositoryPath,
  parseNumstat,
  parseRefs,
  readCommit,
  readCommits,
  readFilePatch,
  verifyRepository,
};
