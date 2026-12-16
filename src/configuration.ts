/**
 * @license
 * Copyright Worktile Inc All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://github.com/worktile/pkg-manager/blob/master/LICENSE
 */
import { cosmiconfigSync, defaultLoadersSync, getDefaultSearchPlacesSync, OptionsSync } from 'cosmiconfig';

const moduleName = 'wpm';

/**
 * cosmiconfig 只给异步加载提供 `.mjs` loader，同步加载（wpm 用的是 cosmiconfigSync）会抛
 * `No loader specified for extension ".mjs"`。这里补一个同步 loader：Node >= 20.19 / >= 22.12
 * 起 require() 可以直接加载 ESM，取 default 导出作为配置对象。
 */
const loadMjsSync = function (filepath: string) {
    let loaded: Record<string, unknown> | undefined;
    try {
        loaded = require(filepath);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ERR_REQUIRE_ESM') {
            throw new Error(
                `[wpm] Unable to load ESM configuration ${filepath} synchronously, require Node.js >= 20.19 or >= 22.12, or use a .js/.cjs/.ts configuration file.`
            );
        }
        throw error;
    }
    return loaded && loaded.default !== undefined ? loaded.default : loaded;
};

// cosmiconfig 的同步 searchPlaces 里没有 `.mjs`（只有异步列表有），在默认值基础上补齐，
// 让 `.wpmrc.mjs` 与 `wpm.config.mjs` 也能被自动发现，同时保留默认的 `.config/` 查找。
const searchPlaces = [...getDefaultSearchPlacesSync(moduleName), `.${moduleName}rc.mjs`, `${moduleName}.config.mjs`];

const loaders = { ...defaultLoadersSync, '.mjs': loadMjsSync };

export const getConfiguration = function (options?: OptionsSync, configPath?: string) {
    const exploreSync = cosmiconfigSync(moduleName, {
        ...options,
        loaders: { ...loaders, ...options?.loaders },
        searchPlaces: options?.searchPlaces ?? searchPlaces
    });
    const result = configPath ? exploreSync.load(configPath) : exploreSync.search();

    if (result && !result.isEmpty) {
        if (!result.config || typeof result.config !== 'object') {
            const source = configPath ?? result.filepath ?? searchPlaces.join(',');
            throw Error(`[wpm] Invalid configuration in ${source} provided. Expected an object but found ${typeof result.config}.`);
        }
        return result.config;
    }
    if (configPath) {
        throw Error(`[wpm] Invalid or empty configuration in ${configPath}.`);
    }
    // don't throw error when rc file has not exists.
    return {};
};
