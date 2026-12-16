/**
 * @license
 * Copyright Worktile Inc All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://github.com/worktile/pkg-manager/blob/master/LICENSE
 */
import sinon from 'sinon';
import simpleGit from 'simple-git/promise';
import { expect } from 'chai';
import { Handler } from './handler';
import { Lifecycle } from '../lifecycles/lifecycle';
import { CommandOptions, Skip } from '../interface';
import { createSimpleGitMock, SimpleGitMock } from '../test/simple-git';

class TestHandler extends Handler {
    name = 'test';

    getLifecycles(): Lifecycle[] {
        return [];
    }

    async verify() {
        return true;
    }

    async prepare() {
        return;
    }

    async prepareContextForTest() {
        await this.prepareContext();
    }
}

describe('#pm-handler', () => {
    let gitMock: SimpleGitMock;

    beforeEach(() => {
        gitMock = createSimpleGitMock();
        gitMock.status.resolves({ current: 'develop', files: [] } as any);
        sinon.stub(simpleGit as any, 'call').returns(gitMock as any);
    });

    afterEach(() => {
        sinon.restore();
    });

    function createHandler(options: CommandOptions = {}): TestHandler {
        return new TestHandler({
            ...options,
            cwd: process.cwd(),
            allowBranch: ['develop'],
            skip: { confirm: true, ...(options.skip ?? {}) } as Skip
        });
    }

    it('should pull the target branch by default', async () => {
        const handler = createHandler();

        await handler.prepareContextForTest();

        expect(gitMock.pull.calledOnce).equals(true);
        expect(gitMock.pull.firstCall.args[0]).equals('develop');
    });

    it('should skip pulling the target branch when skip.pull is true', async () => {
        const handler = createHandler({ skip: { pull: true } });

        await handler.prepareContextForTest();

        expect(gitMock.pull.called).equals(false);
    });

    it('should not pull the target branch in dry run mode', async () => {
        const handler = createHandler({ dryRun: true });

        await handler.prepareContextForTest();

        expect(gitMock.pull.called).equals(false);
    });
});
