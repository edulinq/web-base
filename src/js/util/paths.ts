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

// Get the extension (including the leading period).
// See splitExt().
function ext(path: PosixPath): string {
    return splitExt(path)[1];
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

        path = normalize([path, other].join(SEP));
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

// Get the path without extension  and extension (including the leading period) for a path.
// A two-element array is always returned such that calling `join('')` on the returned value will yield the same normalized path passed in.
// If there are multiple extension (e.g., `foo.tar.gz`), only the last extension is returned.
// If a file has no extension (e.g., `my-file`), an empty string is returned.
function splitExt(path: PosixPath): [PosixPath, string] {
    path = normalize(path)

    let parts = split(path)
    let filename = parts[parts.length - 1]

    if ((filename === '.') || (filename === '..')) {
        return [path, ''];
    }

    let index = filename.lastIndexOf('.');
    if (index === -1) {
        return [path, ''];
    }

    parts[parts.length - 1] = filename.slice(0, index);
    return [rawJoin(parts), filename.slice(index, filename.length)];
}

export {
    SEP,

    PosixPath,

    basename,
    dirname,
    ext,
    isAbs,
    join,
    normalize,
    rawJoin,
    split,
    splitExt,
}
