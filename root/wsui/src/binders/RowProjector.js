// wsui/src/binders/RowProjector.js


export class RowProjector {
    /** @type {HTMLElement}*/
    parent

    /** @type {Map<any,any>}*/
    rows

    /** @type {function | undefined}*/
    filter

    /** @type {function | undefined}*/
    sorter


    /**
     * @param {HTMLElement} listParentElement
     */
    constructor(listParentElement) {
        if (!(listParentElement instanceof HTMLElement)) {
            throw new Error("RowProjector requires a valid parent HTMLElement");
        }

        this.parent = listParentElement;

        // key -> { element, cleanup?, connections?, valueBox?, bindContext?, ... }
        this.rows = new Map();
    }

    // ------------------------------------------------------------------
    // PUBLIC API
    // ------------------------------------------------------------------

    /**
     *
     * @param {string} key
     * @param {any} entry
     */
    put(key, entry) {
        if (!entry || !(entry.element instanceof HTMLElement)) {
            throw new Error("RowProjector.put requires entry.element to be an HTMLElement");
        }

        this.rows.set(key, entry);
        this.reproject();
    }

    /**
     * Delete the specified row from  the DOM and row cache.
     * @param {string} key
     */
    delete(key) {
        const entry = this.rows.get(key);
        if (!entry) return;

        if (entry.cleanup?.run) {
            entry.cleanup.run("row:delete");
        }

        entry.element.remove();
        this.rows.delete(key);
    }

    clear() {
        for (const key of Array.from(this.rows.keys())) {
            this.delete(key);
        }
    }

    /**
     * Set a filter function used for hiding / showing projected rows
     * @param {function} filter
     */
    setFilter(filter) {
        this.filter = filter

        this.reproject();
    }

    /**
     * Set a sort function used for ordering projected rows
     * @param {function} sorter
     */
    setSort(sorter) {
        this.sorter = sorter

        this.reproject();
    }

    // ------------------------------------------------------------------
    // PROJECTION CORE
    // ------------------------------------------------------------------

    reproject() {
        const visibleKeys = this.computeVisibleKeys();
        const orderedKeys = this.sortKeys(visibleKeys);

        this.applyVisibility(visibleKeys);
        this.reorderDom(orderedKeys);
    }

    computeVisibleKeys() {
        const result = [];

        for (const [key, entry] of this.rows.entries()) {
            const passes =
                this.filter
                    ? !!this.filter(key, entry)
                    : true;

            if (passes) {
                result.push(key);
            }
        }

        return result;
    }

    /**
     * @param {Array<any>} keys
     * @returns {Array<any>}
     */
    sortKeys(keys) {
        if (!this.sorter) return keys;

        return keys.slice().sort((a, b) => {
            const ea = this.rows.get(a);
            const eb = this.rows.get(b);
            // @ts-ignore
            return this.sorter(a, b, ea, eb);
        });
    }

    /**
     * @param {Array<any>} visibleKeys
     */
    applyVisibility(visibleKeys) {
        const visibleSet = new Set(visibleKeys);

        for (const [key, entry] of this.rows.entries()) {
            if (visibleSet.has(key)) {
                this.show(entry.element);
            } else {
                this.hide(entry.element);
            }
        }
    }

    /**
     * Correct DOM reordering:
     *
     * - Only reorders projected row elements
     * - Does NOT prepend above templates or static children
     * - Uses append() which naturally moves nodes if already present
     */
    /**
     * @param {Array<any>} orderedKeys
     */

    reorderDom(orderedKeys) {

        for (const key of orderedKeys) {
            const entry = this.rows.get(key);
            if (!entry) continue;

            // Append moves existing nodes without recreating them
            this.parent.append(entry.element);
        }
    }

    // ------------------------------------------------------------------
    // VISIBILITY HELPERS
    // ------------------------------------------------------------------

    /**
     * @param {HTMLElement} element
     */
    hide(element) {
        element.hidden = true;
        element.setAttribute("aria-hidden", "true");
        element.inert = true;
    }

    /**
     * @param {HTMLElement} element
     */
    show(element) {
        element.hidden = false;
        element.removeAttribute("aria-hidden");
        element.inert = false;
    }

    // ------------------------------------------------------------------
    // DEBUG HELPERS
    // ------------------------------------------------------------------

    get keys() {
        return Array.from(this.rows.keys());
    }

    get visibleKeys() {
        return this.computeVisibleKeys();
    }

    get orderedKeys() {
        return this.sortKeys(this.visibleKeys);
    }
}
