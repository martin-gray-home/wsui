import { DataProvider } from "../data/DataProvider.js";
import { DataValue } from "../data/DataValue.js";
import { Checkpoint } from "../core/Checkpoint.js";
import { Logger } from "../core/Logger.js";

/**
 * I18nDataProvider
 *
 * PURE STATE PROVIDER
 *
 * Responsibilities:
 *  - load translation dictionaries
 *  - flatten them into translation keys
 *  - expose a DataValue<Map>
 *
 * NON-responsibilities:
 *  - no DOM access
 *  - no lifecycle timing
 *  - no provider-level notify()
 */
export class I18nDataProvider extends DataProvider {

    constructor(options = {}) {
        super();

        this.logger = new Logger("I18nDataProvider");
        this.currentLocale = options.locale || "en";

        // viewId -> dictionary
        this.namespaceTranslations = new Map();

        // flattened translations
        this.translationMap = new Map();
        this.dataValue = new DataValue(this.translationMap);

        this.translationFunction =
            options.translationFunction ||
            ((key, locale) => key);
    }

    // ---------------------------------------------------------------------
    // CONFIGURATION
    // ---------------------------------------------------------------------

    setLocale(locale) {
        Checkpoint.invariant(
            typeof locale === "string" && locale.length > 0,
            "Locale must be a non-empty string"
        );

        if (this.currentLocale === locale) {
            return this;
        }

        this.currentLocale = locale;
        this.rebuildTranslations("locale-change");
        return this;
    }

    ingestViewTranslations(viewId, translationObject) {
        Checkpoint.invariant(
            typeof viewId === "string" && viewId.length > 0,
            "viewId must be a non-empty string"
        );

        Checkpoint.invariant(
            typeof translationObject === "object" && translationObject !== null,
            "Translation data must be an object"
        );

        this.namespaceTranslations.set(viewId, translationObject);
        this.rebuildTranslations(`view-ingest:${viewId}`);
        return this;
    }

    async loadTranslationsFromFile(viewId, path) {
        Checkpoint.invariant(
            typeof viewId === "string" && viewId.length > 0,
            "viewId must be a non-empty string"
        );

        Checkpoint.invariant(
            typeof path === "string" && path.length > 0,
            "Translation path must be a non-empty string"
        );

        await Checkpoint.action({
            label: `Load i18n translations for ${viewId} from ${path}`,
            handler: async () => {
                const response = await fetch(path);
                const json = await response.json();
                this.ingestViewTranslations(viewId, json);
            }
        }).execute();

        return this;
    }

    // ---------------------------------------------------------------------
    // INTERNALS
    // ---------------------------------------------------------------------

    rebuildTranslations(reason) {
        this.logger.debug(
            `Rebuilding translations (reason="${reason}", locale="${this.currentLocale}")`
        );

        const newMap = new Map();

        for (const [namespace, dictionary] of this.namespaceTranslations) {
            this.flattenNamespace(namespace, dictionary, newMap);
        }

        // SINGLE observable output
        this.translationMap = newMap;
        this.dataValue.set(newMap);
    }

    flattenNamespace(namespace, object, outputMap, path = []) {
        for (const [key, value] of Object.entries(object)) {
            const nextPath = [...path, key];

            if (typeof value === "string") {
                const translationKey =
                    [namespace, ...nextPath].join(".");

                outputMap.set(
                    translationKey,
                    this.resolveTranslation(translationKey, value)
                );
            }
            else if (typeof value === "object" && value !== null) {
                this.flattenNamespace(
                    namespace,
                    value,
                    outputMap,
                    nextPath
                );
            }
        }
    }

    resolveTranslation(translationKey, fallbackValue) {
        try {
            const resolved =
                this.translationFunction(
                    translationKey,
                    this.currentLocale
                );

            return resolved === translationKey
                ? fallbackValue
                : resolved;
        }
        catch (error) {
            this.logger.error(
                `Translation failed for key="${translationKey}"`,
                error
            );
            return fallbackValue;
        }
    }
}
