import * as paths from './paths';

describe("paths.normalize() base", function() {
    // [[input, expected], ...]
    const testCases: Array<[paths.PosixPath, paths.PosixPath]> = [
        ['', '.'],
        ['/', '/'],
        ['//', '/'],

        ['a', 'a'],
        ['/a', '/a'],
        ['a/b', 'a/b'],
        ['/a/b', '/a/b'],

        ['a/', 'a'],
        ['/a//', '/a'],

        [' a', 'a'],
        ['a ', 'a'],
        ['\ta\n', 'a'],

        ['.', '.'],
        ['/.', '/'],
        ['./.', '.'],
        ['a/.', 'a'],
        ['./a', 'a'],
        ['a/./b', 'a/b'],
        ['/a/./b', '/a/b'],

        ['/a/..', '/'],
        ['a/..', '.'],
        ['/a/../b', '/b'],
        ['/..', '/'],
        ['/../a', '/a'],
        ['..', '..'],
        ['../a', '../a'],
    ];

    test.each(testCases)("'%s'", function(input, expected) {
        expect(paths.normalize(input)).toBe(expected);
    });
});

describe("paths.basename() base", function() {
    // [[input, expected], ...]
    const testCases: Array<[paths.PosixPath, paths.PosixPath]> = [
        ['', ''],
        ['/', '/'],
        ['//', '/'],

        ['a', 'a'],
        ['/a', 'a'],
        ['a/b', 'b'],
        ['/a/b', 'b'],
        ['/a//b', 'b'],

        ['a/', 'a'],
        ['/a/', 'a'],
        ['a/b/', 'b'],
        ['/a/b//', 'b'],
        ['/a//b///', 'b'],
    ];

    test.each(testCases)("'%s'", function(input, expected) {
        expect(paths.basename(input)).toBe(expected);
    });
});

describe("paths.dirname() base", function() {
    // [[input, expected], ...]
    const testCases: Array<[paths.PosixPath, paths.PosixPath]> = [
        ['', ''],
        ['/', '/'],
        ['//', '/'],

        ['a', ''],
        ['/a', '/'],
        ['a/b', 'a'],
        ['/a/b', '/a'],
        ['/a//b', '/a'],
    ];

    test.each(testCases)("'%s'", function(input, expected) {
        expect(paths.dirname(input)).toBe(expected);
    });
});

describe("paths.isAbs() base", function() {
    // [[input, expected], ...]
    const testCases: Array<[paths.PosixPath, boolean]> = [
        ['', false],
        ['/', true],
        ['//', true],

        ['a', false],
        ['/a', true],
        ['a/b', false],
        ['/a/b', true],
        ['/a//b', true],
    ];

    test.each(testCases)("'%s'", function(input, expected) {
        expect(paths.isAbs(input)).toBe(expected);
    });
});

describe("paths.join() base", function() {
    // [[base, other, expected], ...]
    const testCases: Array<[paths.PosixPath, Array<paths.PosixPath>, paths.PosixPath]> = [
        ['', [''], '.'],
        ['/', [],  '/'],

        ['a', ['b'], 'a/b'],
        ['/a', ['b'], '/a/b'],
        ['a/b', ['c', 'd'], 'a/b/c/d'],
        ['/a/b', ['c'], '/a/b/c'],

        ['a', ['/b'], '/b'],
        ['/a', ['/b'], '/b'],
        ['a', ['b', '/c'], '/c'],
        ['/a', ['/b', '/c'], '/c'],
        ['/a', ['/b', '/c', 'd'], '/c/d'],
    ];

    test.each(testCases)("'%s'.join(%s)", function(base, other, expected) {
        expect(paths.join(base, ...other)).toBe(expected);
    });
});

describe("paths.split() base", function() {
    // [[input, expected], ...]
    const testCases: Array<[paths.PosixPath, Array<string>]> = [
        ['', ['.']],
        ['/', ['/']],
        ['//', ['/']],

        ['a', ['a']],
        ['/a', ['/', 'a']],
        ['a/b', ['a', 'b']],
        ['/a/b', ['/', 'a', 'b']],

        ['a/', ['a']],
        ['/a//', ['/', 'a']],
    ];

    test.each(testCases)("'%s'", function(input, expected) {
        expect(paths.split(input)).toStrictEqual(expected);
    });
});

describe("paths.rawJoin() base", function() {
    // [[input, expected], ...]
    const testCases: Array<[Array<paths.PosixPath>, paths.PosixPath]> = [
        [[''], '.'],
        [['/'], '/'],
        [['/', '/', '//'], '/'],

        [['a'], 'a'],
        [['/', 'a'], '/a'],
        [['a', 'b'], 'a/b'],
        [['/', 'a', 'b'], '/a/b'],

        [['a', '/'], 'a'],
        [['/', 'a', '//'], '/a'],
    ];

    test.each(testCases)("'%s'", function(input, expected) {
        expect(paths.rawJoin(input)).toStrictEqual(expected);
    });
});

describe("paths.splitExt() base", function() {
    // [[input, expected], ...]
    const testCases: Array<[string, [paths.PosixPath, string]]> = [
        ['', ['.', '']],
        ['/', ['/', '']],
        ['a', ['a', '']],

        ['.', ['.', '']],
        ['..', ['..', '']],
        ['...', ['..', '.']],

        ['a.txt', ['a', '.txt']],
        ['/a.txt', ['/a', '.txt']],
        ['a/b.txt', ['a/b', '.txt']],
        ['/a/b.txt', ['/a/b', '.txt']],

        ['a/../b.txt', ['b', '.txt']],
        ['/a/./b.txt', ['/a/b', '.txt']],
        ['/a/../b.txt', ['/b', '.txt']],

        ['a.', ['a', '.']],
        ['.a.txt', ['.a', '.txt']],
        ['a.tar.gz', ['a.tar', '.gz']],
    ];

    test.each(testCases)("'%s'", function(input, expected) {
        expect(paths.splitExt(input)).toStrictEqual(expected);
    });
});
