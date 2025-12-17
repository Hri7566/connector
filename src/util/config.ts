import { existsSync, readFileSync, watchFile, writeFileSync } from "node:fs";
import YAML from "yaml";
import { Logger } from "./Logger";

/**
 * Mix two objects together
 * @param object Object to mix into
 * @param record Data to be mixed in
 * @param deep Whether to deep-copy nested objects (on by default)
 * @returns Whether the object has new keys
 */
export function mix(
    object: Record<string, unknown>,
    record: Record<string, unknown>,
    deep = true
) {
    let changed = false;

    for (const key of Object.keys(record)) {
        if (typeof object[key] === "undefined") {
            object[key] = record[key];
            changed = true;
        }

        if (
            deep === true &&
            typeof object[key] === "object" &&
            !Array.isArray(object[key])
        ) {
            mix(
                object[key] as Record<string, unknown>,
                record[key] as Record<string, unknown>
            );
        }
    }

    return changed;
}

const configCache = new Map<string, unknown>();
const logger = new Logger("Config Loader");

/**
 * Load a YAML configuration file with automatic reloading.
 * The contents of the returned object will change if the config file is modified.
 * This works through creating a proxy object to reference a cached version of the config that can be modified loosely.
 * **CAUTION**: Do not load a single config file multiple times and instead load it once and export it.
 * Example:
 * ```ts
 * const config = loadConfig("config/user.yml", { color: "#696969", name: "seq.wtf" });
 * ```
 * @param path Path to configuration file
 * @param defaultConfig Default configuration values if config file does not load correctly
 * @param allowWrite Whether to allow writing the default config if none exists or is not loaded correctly (use caution as comments may not be saved)
 */
export function loadConfig<T>(
    path: string,
    defaultConfig: T,
    allowWrite = true
) {
    if (!configCache.has(path)) {
        watchFile(path, () => {
            logger.info(`Config "${path}" changed, reloading...`);
            loadConfig(path, defaultConfig, false);
        });
    }

    if (existsSync(path)) {
        const fileData = readFileSync(path);
        const config = YAML.parse(fileData.toString());

        const changed = mix(config, defaultConfig as Record<string, unknown>);
        if (allowWrite && changed) writeConfig(path, config);
    } else {
        configCache.set(path, defaultConfig);
        if (allowWrite) writeConfig(path, defaultConfig);
    }

    return getProxyConfig<T>(path);
}

/**
 * Write a configuration to the specified path as YAML
 * @param path Path to config file
 * @param config Config data to write
 */
export function writeConfig<T>(path: string, config: T) {
    writeFileSync(path, YAML.stringify(config, { indent: 4 }));
}

export function getProxyConfig<T>(path: string) {
    return new Proxy(
        {},
        {
            get(_target: unknown, name: string) {
                const config = configCache.get(path) as T;

                if (typeof config === "object" && config !== null) {
                    if (name in config)
                        return (config as Record<string, unknown>)[
                            name
                        ] as T[keyof T];
                }
            }
        }
    ) as T;
}

/**
 * Get the cached version of a config
 * @param path File path used to load config
 */
export function getOriginalConfigObject<T>(path: string) {
    return configCache.get(path) as T;
}
