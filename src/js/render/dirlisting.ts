import * as icons from '../render/icons'
import * as mime from '../util/mime'
import * as paths from '../util/paths'
import * as strings from '../util/strings'

type Base64Data = string;

// The different types of dirents supported by the directory listing.
enum DirentType {
    // Directories
    Dir = 'dir',

    // Regular Files
    File = 'file',

    // Everything Else
    Other = 'other',
}

class Dirent {
    // The base name of this dirent.
    name: string;

    // The dirent type (not extension/MIME).
    type: DirentType;

    constructor(name: string, type: DirentType) {
        this.name = name;
        this.type = type;
    }

    public getIcon(): Element {
        if (this.type === DirentType.Dir) {
            return icons.getElement('f-dir');
        }

        if (this.type !== DirentType.File) {
            return icons.getElement('f-unknown');
        }

        let mimeType = mime.EXT_TO_MIME[paths.ext(this.name)];
        if (mimeType == null) {
            return icons.getElement('f-empty');
        }

        if (mimeType.startsWith('image/')) {
            return icons.getElement('image');
        }

        if (mimeType.startsWith('image/')) {
            return icons.getElement('image');
        }

        if (mimeType.startsWith('application/') || mimeType.endsWith('javascript')) {
            return icons.getElement('f-tag');
        }

        return icons.getElement('f-empty');
    }

    public static compare(a: Dirent, b: Dirent): number {
        return Dirent._compare(a, b, strings.stringCompare);
    }

    public static caseInsensitiveCompare(a: Dirent, b: Dirent): number {
        return Dirent._compare(a, b, strings.caseInsensitiveStringCompare);
    }

    private static _compare(a: Dirent, b: Dirent, stringCompareFunc: strings.StringCompareFunc): number {
        // Put dirs first.
        if ((a.type === DirentType.Dir) && (b.type !== DirentType.Dir)) {
            return -1;
        } else if ((a.type !== DirentType.Dir) && (b.type === DirentType.Dir)) {
            return 1;
        }

        // Everyone else is compared by name.
        return stringCompareFunc(a.name, b.name);
    }
}

// A function for listing the specified directory.
type ListDirFunc = (path: paths.PosixPath) => Promise<Array<Dirent>>;

// Read the contents of a file and get the binary content as base64.
type ReadFileFunc = (path: paths.PosixPath) => Promise<Base64Data>;

// A handler for clicking on items in the directory listing.
type ClickHandlerFunc = (dirListing: DirListing, path: paths.PosixPath, dirent: Dirent, event: Event) => void;

class DirListingOptions {
    // The root directory to be listed.
    // The directory listing will make an effort to not list anything outside of root
    // (but any server should not rely on this).
    root: paths.PosixPath = '';

    // If supplied, this base dir will be used to shorten the displayed breadcrumb path.
    // The shortening will be purely lexical.
    baseDir: string | undefined = undefined;

    // The function to list a directory.
    listDirFunc: ListDirFunc | undefined = undefined;

    // The function to read the contents of a file.
    readFileFunc: ReadFileFunc | undefined = undefined;

    // The handler for clicking on a file (any non-directory).
    fileClickHandler: ClickHandlerFunc | undefined = undefined;

    // The handler for clicking on a directory.
    // Overriding this will override the default functionality of expanding the selected directory.
    dirClickHandler: ClickHandlerFunc | undefined = DirListing.defaultDirClickHandler;

    // Cache seen directories.
    // This option only affects writes to the cache, not reads.
    cacheDirs: boolean = true;

    // Cache seen files.
    // This option only affects writes to the cache, not reads.
    cacheFiles: boolean = false;
}

// A simple directory listing that shows the contents of some abstract directory.
// The caller is responsible for supplying functions to get directory/file contents.
class DirListing {
    // The element that contains this directory listing.
    element: HTMLElement;

    // A cache of already expanded directories.
    dirsCache: Record<paths.PosixPath, Array<Dirent>>;

    // A cache of already read files.
    filesCache: Record<paths.PosixPath, Base64Data>;

    // The options for this directory listing.
    options: DirListingOptions;

    constructor(options: DirListingOptions = new DirListingOptions()) {
        this.options = Object.assign(new DirListingOptions(), options);

        if ((options.root == null) || (paths.normalize(this.options.root).length == 0)) {
            throw new Error("DirListing root cannot be empty/null.");
        }

        this.options.root = paths.normalize(this.options.root);

        if (this.options.baseDir != null) {
            this.options.baseDir = paths.normalize(this.options.baseDir);
        }

        this.dirsCache = {};
        this.filesCache = {};

        this.element = this.createContainerElement();
    }

    clearCache() {
        this.dirsCache = {};
        this.filesCache = {};
    }

    loadDir(path: paths.PosixPath | undefined = undefined) {
        let self = this;

        if (path == null) {
            path = this.options.baseDir ?? this.options.root;
        }

        this.renderDirents(path).then(function(body) {
            let crumbs = self.renderCrumbs(path);
            self.element.replaceChildren(crumbs, body);
        });
    }

    private renderCrumbs(path: paths.PosixPath): HTMLElement {
        let self = this;

        let crumbs = document.createElement('div');
        crumbs.classList.add('breadcrumbs');

        path = paths.normalize(path);
        let replacedBaseDir = false;

        if ((this.options.baseDir != null) && path.startsWith(this.options.baseDir)) {
            // Use a unicode dot instead of period to make it look nicer (it will not be used in any path operations).
            path = path.replace(this.options.baseDir, '•');
            replacedBaseDir = true;
        }

        // Because the display path may have been reduced using the baseDir,
        // we may need different places to hold what we are showing vs paths we are computing.
        let displayParts = paths.split(path, false);
        let joinParts = Array.from(displayParts);
        if (replacedBaseDir) {
            joinParts[0] = (this.options.baseDir as string);
        }

        for (let i = 0; i < displayParts.length; i++) {
            let subpath = paths.rawJoin(joinParts.slice(0, i + 1));

            let crumb = document.createElement('span');
            crumb.classList.add('pointer');
            crumb.textContent = displayParts[i];

            crumb.addEventListener('click', function(event) {
                self.loadDir(subpath);
            });

            crumbs.appendChild(crumb);
        }

        return crumbs;
    }

    private async renderDirents(path: paths.PosixPath): Promise<HTMLElement> {
        let self = this;

        path = paths.normalize(path);

        let body = document.createElement('div');
        body.classList.add('dirents');

        let dirents = Array.from(await this.listDir(path));

        // If we are not at root, add in a parent entry.
        if (path !== this.options.root) {
            dirents.unshift(new Dirent('..', DirentType.Dir));
        }

        for (const dirent of dirents) {
            let direntPath = paths.join(path, dirent.name);
            let icon = this.getIcon(dirent);

            let label = document.createElement('span');
            label.textContent = dirent.name;

            let item = document.createElement('div');
            item.replaceChildren(icon, label);

            // Disable single click.
            item.addEventListener('click', function(event) {
                event.stopPropagation();
            });

            // Register double click.
            item.addEventListener('dblclick', function(event) {
                event.stopPropagation();

                let handler = undefined;
                if (dirent.type == DirentType.Dir) {
                    handler = self.options.dirClickHandler;
                } else {
                    handler = self.options.fileClickHandler;
                }

                if (handler == null) {
                    return;
                }

                handler(self, direntPath, dirent, event);
            });

            body.appendChild(item);
        }

        return body;
    }

    public static defaultDirClickHandler(dirListing: DirListing, path: paths.PosixPath, dirent: Dirent, event: Event) {
        dirListing.loadDir(path);
    }

    public getIcon(dirent: Dirent): Element {
        return dirent.getIcon();
    }

    // Create the HTML element for the container of this listing.
    protected createContainerElement(): HTMLElement {
        let container = document.createElement('div');
        container.classList.add('edq-dir-listing');

        return container;
    }

    protected listDir(path: paths.PosixPath): Promise<Array<Dirent>> {
        let self = this;

        let dirents = this.dirsCache[path];
        if (dirents != null) {
            return Promise.resolve(dirents);
        }

        if (this.options.listDirFunc == null) {
            throw new Error("No function found to list directories.");
        }

        return this.options.listDirFunc(path).then(function(dirents) {
            dirents.sort(Dirent.caseInsensitiveCompare);

            if (self.options.cacheDirs) {
                self.dirsCache[path] = dirents;
            }

            return dirents;
        });
    }

    protected readFile(path: paths.PosixPath): Promise<Base64Data> {
        let self = this;

        let data = this.filesCache[path];
        if (data != null) {
            return Promise.resolve(data);
        }

        if (this.options.readFileFunc == null) {
            throw new Error("No function found to read files.");
        }

        return this.options.readFileFunc(path).then(function(data) {
            if (self.options.cacheFiles) {
                self.filesCache[path] = data;
            }

            return data;
        });
    }
}

// A directory listing operating fully from a cache.
// Attempting to use any path not specified on construction will throw an error.
class CachedDirListing extends DirListing {
    constructor(
        dirs: Record<paths.PosixPath, Array<Dirent>>,
        files: Record<paths.PosixPath, Base64Data>,
        options: DirListingOptions = new DirListingOptions(),
    ) {
        options.listDirFunc = undefined;
        options.readFileFunc = undefined;

        super(options);

        this.dirsCache = dirs;
        this.filesCache = files;
    }
}

export {
    DirentType,
    Dirent,

    ListDirFunc,
    ReadFileFunc,

    DirListing,
    CachedDirListing,
}
