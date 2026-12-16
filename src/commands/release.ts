/**
 * @license
 * Copyright Worktile Inc All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://github.com/worktile/pkg-manager/blob/master/LICENSE
 */

import { CommandModule } from 'yargs';
import _ from 'lodash';
import { CommandOptions } from '../interface';
import { defaults } from '../defaults';
import { ReleaseHandler } from '../handlers';
import { logger } from '../logger';

export const releaseCommand: CommandModule = {
    command: ['release [releaseAs]'],
    describe: 'Release package or project contains bump version, changelog, create release branch, push',
    builder: (yargs) => {
        yargs
            .option('skip', {
                alias: 's',
                // choices: ['bump', 'changelog', 'commit', 'branch', 'push'],
                desc: `Map of steps and checks in the release process that should be skipped`,
                default: defaults.skip
            })
            .option('release-branch-format', {
                desc: `Release branch format`,
                default: defaults.releaseBranchFormat
            })
            .option('release-commit-message-format', {
                desc: `Release commit message format`,
                default: defaults.releaseCommitMessageFormat
            })
            .option('bump-files', {
                default: defaults.bumpFiles,
                desc: `List of files in the release bump process`,
                array: true
            })
            .option('preset', {
                default: defaults.preset,
                desc: `Commit message guideline preset, see https://github.com/conventional-changelog/conventional-changelog`,
                string: true
            })
            .option('commit-all', {
                alias: 'a',
                default: defaults.commitAll,
                desc: `Commit all staged changes, not just files affected by wpm`,
                boolean: true
            })
            .option('infile', {
                alias: 'i',
                describe: 'Read the CHANGELOG from this file',
                default: defaults.infile
            })
            .option('packages', {
                desc: `Packages to release, array of { path: string; bumpFiles?: BumpFile[]; infile?: string }`,
                type: 'array'
            })
            .option('skip.confirm', {
                desc: `Skip confirmation prompt`,
                boolean: true
            })
            .option('skip.pull', {
                desc: `Skip pulling the target branch from remote before release`,
                boolean: true
            })
            .option('skip.versionCheck', {
                desc: 'Skip the requirement that the target version must be greater than the current version. The target must still be valid SemVer.',
                boolean: true
            });

        return yargs;
    },
    handler: async (argv: any) => {
        if (!_.isObject(argv.skip)) {
            return logger.warn(`--skip args(${argv.skip}) is invalid, please use --skip.bump --skip.changelog`);
        }
        const options: CommandOptions = {
            dryRun: argv.dryRun,
            force: argv.force,
            skip: argv.skip,
            defaultBranch: argv.defaultBranch,
            allowBranch: argv.allowBranch,
            releaseBranchFormat: argv.releaseBranchFormat,
            releaseCommitMessageFormat: argv.releaseCommitMessageFormat,
            releaseAs: argv.releaseAs,
            bumpFiles: argv.bumpFiles,
            issueUrlFormat: argv.issueUrlFormat,
            preset: argv.preset,
            commitAll: argv.commitAll,
            hooks: argv.hooks,
            infile: argv.infile,
            tagPrefix: argv.tagPrefix,
            cwd: defaults.cwd,
            packages: argv.packages,
            packageJsonPath: argv.packageJsonPath
        };
        const handler = new ReleaseHandler(options);
        await handler.start().catch((error) => {
            logger.error(error);
        });
    }
};
