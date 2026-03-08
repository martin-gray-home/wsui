/* global chrome */

(function () {
    const DATABASE_NAME = "local-event-recorder";
    const DATABASE_VERSION = 1;
    const STORE_NAME = "records";

    const RECORDABLE_EVENTS = ["pointerup", "click", "keyup", "input"];

    /** @type {boolean} */
    let isRecording = false;

    /** @type {string | null} */
    let sessionId = null;

    /** @type {number} */
    let sequence = 0;

    /** @type {number} */
    let recordCountCache = 0;

    /** @type {IDBDatabase | null} */
    let database = null;

    /** @type {{ lastClickAtMs: number, lastClickTargetKey: string }} */
    const dedupeState = { lastClickAtMs: 0, lastClickTargetKey: "" };

    // ---------------------------
    // IndexedDB helpers
    // ---------------------------

    function openDatabase() {
        if (database) return Promise.resolve(database);

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
                    store.createIndex("bySessionId", "sessionId", { unique: false });
                    store.createIndex("bySequence", ["sessionId", "seq"], { unique: false });
                }
            };

            request.onsuccess = () => {
                database = request.result;
                resolve(database);
            };

            request.onerror = () => reject(request.error);
        });
    }

    async function putRecord(record) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readwrite");
            const store = transaction.objectStore(STORE_NAME);
            store.put(record);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }

    async function clearAll() {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readwrite");
            const store = transaction.objectStore(STORE_NAME);
            const request = store.clear();
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async function getCountForSession(sessionIdValue) {
        if (!sessionIdValue) return 0;
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readonly");
            const store = transaction.objectStore(STORE_NAME);
            const index = store.index("bySessionId");
            const request = index.count(sessionIdValue);
            request.onsuccess = () => resolve(request.result || 0);
            request.onerror = () => reject(request.error);
        });
    }

    async function exportJsonlForSession(sessionIdValue) {
        const db = await openDatabase();
        const lines = [];

        await new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_NAME, "readonly");
            const store = transaction.objectStore(STORE_NAME);
            const index = store.index("bySessionId");
            const range = IDBKeyRange.only(sessionIdValue);

            const request = index.openCursor(range);
            request.onsuccess = () => {
                const cursor = request.result;
                if (!cursor) {
                    resolve();
                    return;
                }
                lines.push(JSON.stringify(cursor.value));
                cursor.continue();
            };
            request.onerror = () => reject(request.error);
        });

        // Sort by seq to be deterministic (IndexedDB cursor order isn’t guaranteed by index value alone)
        lines.sort((a, b) => {
            const aSeq = safeParseSeq(a);
            const bSeq = safeParseSeq(b);
            return aSeq - bSeq;
        });

        return lines.join("\n") + (lines.length ? "\n" : "");
    }

    function safeParseSeq(jsonLine) {
        try {
            const object = JSON.parse(jsonLine);
            return Number(object.seq || 0);
        } catch {
            return 0;
        }
    }

    // ---------------------------
    // Recording control
    // ---------------------------

    function makeSessionId() {
        // readable + unique enough for local tooling
        return `sess-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }

    async function startRecording() {
        if (isRecording) return;

        isRecording = true;
        sessionId = makeSessionId();
        sequence = 0;
        recordCountCache = 0;

        await writeMetaRecord("start");
    }

    async function stopRecording() {
        if (!isRecording) return;
        await writeMetaRecord("stop");

        isRecording = false;
    }

    async function writeMetaRecord(type) {
        const record = {
            id: `${sessionId}-${nextSeq()}`,
            sessionId,
            seq: sequence,
            t: Date.now(),
            kind: "meta",
            type,
            url: location.href,
            title: document.title,
            viewport: [window.innerWidth, window.innerHeight],
            userAgent: navigator.userAgent
        };
        await putRecord(record);
        recordCountCache += 1;
    }

    function nextSeq() {
        sequence += 1;
        return sequence;
    }

    // ---------------------------
    // Navigation recorder
    // ---------------------------

    function installNavigationRecorder() {
        let lastUrl = location.href;

        function emit(type, fromUrl, toUrl) {
            if (!isRecording || !sessionId) return;
            const record = {
                id: `${sessionId}-${nextSeq()}`,
                sessionId,
                seq: sequence,
                t: Date.now(),
                kind: "nav",
                type,
                fromUrl,
                toUrl
            };
            lastUrl = toUrl;
            putRecord(record).then(() => { recordCountCache += 1; }).catch(() => {});
        }

        // Patch pushState/replaceState
        const originalPushState = history.pushState;
        history.pushState = function pushStatePatched(...argumentsList) {
            const fromUrl = location.href;
            const result = originalPushState.apply(this, argumentsList);
            const toUrl = location.href;
            if (toUrl !== fromUrl) emit("pushState", fromUrl, toUrl);
            return result;
        };

        const originalReplaceState = history.replaceState;
        history.replaceState = function replaceStatePatched(...argumentsList) {
            const fromUrl = location.href;
            const result = originalReplaceState.apply(this, argumentsList);
            const toUrl = location.href;
            if (toUrl !== fromUrl) emit("replaceState", fromUrl, toUrl);
            return result;
        };

        window.addEventListener("popstate", () => {
            const toUrl = location.href;
            if (toUrl !== lastUrl) emit("popstate", lastUrl, toUrl);
        }, true);

        window.addEventListener("hashchange", (event) => {
            const fromUrl = event.oldURL || lastUrl;
            const toUrl = event.newURL || location.href;
            if (toUrl !== fromUrl) emit("hashchange", fromUrl, toUrl);
        }, true);

        window.addEventListener("pageshow", () => {
            const toUrl = location.href;
            emit("pageshow", lastUrl, toUrl);
        }, true);

        window.addEventListener("pagehide", () => {
            const toUrl = location.href;
            emit("pagehide", lastUrl, toUrl);
        }, true);
    }

    // ---------------------------
    // Element identity
    // ---------------------------

    function getBestTargetElement(event) {
        const path = typeof event.composedPath === "function" ? event.composedPath() : [];
        for (const item of path) {
            if (item instanceof Element) return item;
        }
        return event.target instanceof Element ? event.target : null;
    }

    function getTextSnippet(element) {
        const tag = element.tagName.toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return "";
        const text = (element.textContent || "").replace(/\s+/g, " ").trim();
        return text.slice(0, 80);
    }

    function getBoundingBox(element) {
        const rect = element.getBoundingClientRect();
        return [
            Math.round(rect.x),
            Math.round(rect.y),
            Math.round(rect.width),
            Math.round(rect.height)
        ];
    }

    function getRedactedValueIfAny(element) {
        const tag = element.tagName.toUpperCase();
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") return undefined;

        if (tag === "INPUT") {
            const type = (element.getAttribute("type") || "").toLowerCase();
            if (type === "password") return "***";
            const autocomplete = (element.getAttribute("autocomplete") || "").toLowerCase();
            if (autocomplete.includes("cc-")) return "***";
        }

        if (tag === "SELECT") {
            return element.value;
        }

        // INPUT/TEXTAREA
        return element.value;
    }

    function looksGeneratedId(id) {
        // very rough heuristic: long mixed ids look auto-generated
        if (!id) return true;
        if (id.length >= 24) return true;
        if (/[0-9]{4,}/.test(id)) return true;
        return false;
    }

    function cssEscape(value) {
        // Minimal escape that works for common cases.
        // If you need full spec compliance, replace with a robust escaper.
        return String(value).replace(/(["\\.#:[\]()>+~*^$|=])/g, "\\$1");
    }

    function buildSelector(element) {
        // 1) data-testid etc.
        const dataAttributes = ["data-testid", "data-test", "data-qa", "data-cy"];
        for (const attributeName of dataAttributes) {
            const value = element.getAttribute(attributeName);
            if (value) return `[${attributeName}="${cssEscape(value)}"]`;
        }

        // 2) id
        const id = element.getAttribute("id");
        if (id && !looksGeneratedId(id)) return `#${cssEscape(id)}`;

        // 3) name for inputs
        const name = element.getAttribute("name");
        if (name && (element.tagName.toUpperCase() === "INPUT" || element.tagName.toUpperCase() === "TEXTAREA")) {
            return `${element.tagName.toLowerCase()}[name="${cssEscape(name)}"]`;
        }

        // 4) aria-label
        const ariaLabel = element.getAttribute("aria-label");
        if (ariaLabel) return `${element.tagName.toLowerCase()}[aria-label="${cssEscape(ariaLabel)}"]`;

        // 5) label[for=id] if available
        if (id) {
            const label = document.querySelector(`label[for="${cssEscape(id)}"]`);
            if (label) {
                const labelText = (label.textContent || "").replace(/\s+/g, " ").trim();
                if (labelText) {
                    // Not a selector by itself, but useful; still return id if we can.
                    if (!looksGeneratedId(id)) return `#${cssEscape(id)}`;
                }
            }
        }

        // 6) fallback: short path
        return buildShortCssPath(element);
    }

    function buildShortCssPath(element) {
        const parts = [];
        let current = element;

        for (let depth = 0; depth < 5 && current && current.nodeType === 1; depth += 1) {
            const tag = current.tagName.toLowerCase();

            // If we find a stable attribute, stop and return.
            const dataTestId = current.getAttribute("data-testid");
            if (dataTestId) {
                parts.unshift(`[data-testid="${cssEscape(dataTestId)}"]`);
                break;
            }

            const id = current.getAttribute("id");
            if (id && !looksGeneratedId(id)) {
                parts.unshift(`#${cssEscape(id)}`);
                break;
            }

            let selector = tag;

            const className = (current.getAttribute("class") || "").trim();
            if (className && className.split(/\s+/).length === 1) {
                // single class is sometimes stable; keep it light
                selector += `.${cssEscape(className)}`;
            }

            // add nth-of-type to disambiguate among same-tag siblings
            const nth = getNthOfType(current);
            selector += `:nth-of-type(${nth})`;

            parts.unshift(selector);
            current = current.parentElement;
        }

        return parts.join(" > ");
    }

    function getNthOfType(element) {
        const tagName = element.tagName;
        let index = 1;
        let sibling = element.previousElementSibling;
        while (sibling) {
            if (sibling.tagName === tagName) index += 1;
            sibling = sibling.previousElementSibling;
        }
        return index;
    }

    function buildTargetBundle(element) {
        const tag = element.tagName.toUpperCase();
        const type = tag === "INPUT" ? (element.getAttribute("type") || "").toLowerCase() : "";
        const role = element.getAttribute("role") || "";
        const aria = element.getAttribute("aria-label") || "";
        const text = getTextSnippet(element);
        const bbox = getBoundingBox(element);

        return {
            selector: buildSelector(element),
            tag,
            type,
            role,
            aria,
            text,
            bbox
        };
    }

    // ---------------------------
    // Event handlers
    // ---------------------------

    function shouldSkipPointerupBecauseClickWillFollow(targetBundle) {
        // If a click happens shortly after pointerup on same selector, treat pointerup as redundant.
        // This heuristic is local to reduce double logs.
        const now = Date.now();
        const targetKey = targetBundle.selector || "";
        const msSinceLastClick = now - dedupeState.lastClickAtMs;

        // We only skip pointerup if we *just* saw a click; otherwise we keep pointerup (e.g., non-click pointers).
        if (msSinceLastClick >= 0 && msSinceLastClick < 250 && dedupeState.lastClickTargetKey === targetKey) {
            return true;
        }
        return false;
    }

    function onDomEvent(event) {
        if (!isRecording || !sessionId) return;

        const element = getBestTargetElement(event);
        if (!element) return;

        const kind = event.type;
        const target = buildTargetBundle(element);

        // basic filtering: ignore input events on document/body
        if ((kind === "input" || kind === "keyup") && (target.tag === "HTML" || target.tag === "BODY")) return;

        // pointerup dedupe vs click (best-effort)
        if (kind === "pointerup" && shouldSkipPointerupBecauseClickWillFollow(target)) return;

        const record = {
            id: `${sessionId}-${nextSeq()}`,
            sessionId,
            seq: sequence,
            t: Date.now(),
            kind,
            url: location.href,
            target
        };

        if (kind === "pointerup" || kind === "click") {
            record.pointer = {
                button: typeof event.button === "number" ? event.button : undefined,
                buttons: typeof event.buttons === "number" ? event.buttons : undefined,
                pointerType: typeof event.pointerType === "string" ? event.pointerType : undefined,
                client: [Math.round(event.clientX || 0), Math.round(event.clientY || 0)],
                mod: {
                    alt: !!event.altKey,
                    ctrl: !!event.ctrlKey,
                    meta: !!event.metaKey,
                    shift: !!event.shiftKey
                }
            };
        }

        if (kind === "click") {
            dedupeState.lastClickAtMs = Date.now();
            dedupeState.lastClickTargetKey = target.selector || "";
        }

        if (kind === "keyup") {
            record.key = {
                key: event.key,
                code: event.code,
                repeat: !!event.repeat,
                mod: {
                    alt: !!event.altKey,
                    ctrl: !!event.ctrlKey,
                    meta: !!event.metaKey,
                    shift: !!event.shiftKey
                }
            };
        }

        if (kind === "input") {
            record.value = getRedactedValueIfAny(element);
            record.inputType = event.inputType || undefined;
        }

        debugLog(kind.toUpperCase(), record);

        putRecord(record).then(() => { recordCountCache += 1; }).catch(() => {});
    }

    function installDomListeners() {
        for (const eventName of RECORDABLE_EVENTS) {
            document.addEventListener(eventName, onDomEvent, true);
        }
    }

    // ---------------------------
    // Messaging (popup control)
    // ---------------------------

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        (async () => {
            if (!message || !message.type) return;

            if (message.type === "RECORDER_START") {
                await startRecording();
                sendResponse({ ok: true });
                return;
            }

            if (message.type === "RECORDER_STOP") {
                await stopRecording();
                sendResponse({ ok: true });
                return;
            }

            if (message.type === "RECORDER_STATUS") {
                const count = sessionId ? await getCountForSession(sessionId) : 0;
                recordCountCache = count;
                sendResponse({ ok: true, isRecording, sessionId, recordCount: count });
                return;
            }

            if (message.type === "RECORDER_CLEAR") {
                await clearAll();
                isRecording = false;
                sessionId = null;
                sequence = 0;
                recordCountCache = 0;
                sendResponse({ ok: true });
                return;
            }

            if (message.type === "RECORDER_EXPORT") {
                if (!sessionId) {
                    sendResponse({ ok: false, filename: "recording.jsonl", jsonl: "" });
                    return;
                }
                const jsonl = await exportJsonlForSession(sessionId);
                const filename = `recording-${sessionId}.jsonl`;
                sendResponse({ ok: true, filename, jsonl });
                return;
            }
        })().catch((error) => {
            sendResponse({ ok: false, error: String(error) });
        });

        return true; // async
    });

    // ---------------------------
    // Init
    // ---------------------------

    installNavigationRecorder();
    installDomListeners();
})();