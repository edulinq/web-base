// Handle POSIX/net-style paths (using forward slashes as separators).
// The functionality here should not be considered robust or suitable for server-side work.
// Leading or trailing whitespace are not allowed in dirent names.

const SEP: string = '/';

type PosixPath = string;

function basename(path: PosixPath): PosixPath {
    path = normalize(path);
    if (path === SEP) {
        return path;
    }

    return path.split(SEP).at(-1) as PosixPath;
}

function dirname(path: PosixPath): PosixPath {
    path = normalize(path);
    if (path === SEP) {
        return path;
    }

    let parts = path.split(SEP).slice(0, -1);

    if (parts.length === 0) {
        return isAbs(path) ? SEP : '';
    }

    if ((parts.length === 1) && (parts[0] === '')) {
        return SEP;
    }

    return parts.join(SEP);
}

function isAbs(path: PosixPath): boolean {
    return normalize(path).startsWith('/');
}

function join(base: PosixPath, ...others: Array<PosixPath>): PosixPath {
    let path = normalize(base);

    for (let other of others) {
        other = normalize(other);
        if (other.length == 0) {
            continue;
        }

        if (isAbs(other)) {
            path = other;
            continue;
        }

        path = [path, other].join(SEP);
    }

    return path;
}

// Normalize a path:
// 1) trim,
// 2) replace multiple slashes with one,
// 3) remove a trailing slash.
function normalize(path: PosixPath): PosixPath {
    console.assert(SEP === '/');

    path = path.trim()
    path = path.replaceAll(/\/\/+/g, '/')

    if (path !== SEP) {
        path = path.replace(/\/$/, '')
    }

    return path;
}

// A join that does not try to resolve absolute paths in the components to join.
// This function will lexically join and SEP and normalize().
// Callers should favor join(), when possible.
function rawJoin(parts: Array<PosixPath>): PosixPath {
    return normalize(parts.join(SEP));
}

// Split a path into its components.
// If the path is absolute, it will always start with a root component (`${SEP}`).
function split(path: PosixPath): Array<string> {
    path = normalize(path);
    if (path === SEP) {
        return [SEP];
    }

    let parts = normalize(path).split(SEP);

    if (isAbs(path)) {
        parts[0] = SEP;
    }

    return parts;
}

export {
    SEP,

    PosixPath,

    basename,
    dirname,
    isAbs,
    join,
    normalize,
    rawJoin,
    split,
}
