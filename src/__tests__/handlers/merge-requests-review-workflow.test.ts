import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MergeRequestHandlers } from '../../handlers/merge-requests.js';

vi.mock('../../client.js');

describe('MergeRequestHandlers - merge & review workflow', () => {
  let h: MergeRequestHandlers;
  let c: any;

  beforeEach(() => {
    c = {
      get: vi.fn(),
      getWithHeaders: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      graphql: vi.fn(),
    };
    h = new MergeRequestHandlers(c);
  });

  describe('mergeMergeRequest', () => {
    it('sends custom commit messages and squash options', async () => {
      c.put.mockResolvedValue({ iid: 5, state: 'merged' });
      const res = await h.mergeMergeRequest({
        project_id: 'group/proj',
        merge_request_iid: 5,
        merge_commit_message: 'Merge it',
        squash_commit_message: 'Squashed',
        squash: true,
        should_remove_source_branch: false,
        sha: 'abc',
      });
      expect(c.put).toHaveBeenCalledWith('/projects/group%2Fproj/merge_requests/5/merge', {
        merge_commit_message: 'Merge it',
        squash_commit_message: 'Squashed',
        squash: true,
        should_remove_source_branch: false,
        sha: 'abc',
      });
      expect(res.content[0].text).toContain('merged');
    });

    it('sends both auto_merge and legacy merge_when_pipeline_succeeds', async () => {
      c.put.mockResolvedValue({});
      await h.mergeMergeRequest({ project_id: '1', merge_request_iid: 2, auto_merge: true });
      expect(c.put).toHaveBeenCalledWith('/projects/1/merge_requests/2/merge', {
        auto_merge: true,
        merge_when_pipeline_succeeds: true,
      });
    });

    it('sends an empty body when no options given', async () => {
      c.put.mockResolvedValue({});
      await h.mergeMergeRequest({ project_id: '1', merge_request_iid: 2 });
      expect(c.put).toHaveBeenCalledWith('/projects/1/merge_requests/2/merge', {});
    });
  });

  describe('draft notes', () => {
    it('lists draft notes', async () => {
      c.get.mockResolvedValue([{ id: 1 }]);
      await h.listMRDraftNotes({ project_id: '1', merge_request_iid: 2 });
      expect(c.get).toHaveBeenCalledWith('/projects/1/merge_requests/2/draft_notes');
    });

    it('creates a draft note with position defaulting position_type', async () => {
      c.post.mockResolvedValue({ id: 9 });
      const position = { base_sha: 'b', start_sha: 's', head_sha: 'h', old_path: 'a.ts', new_path: 'a.ts', new_line: 3 };
      await h.createMRDraftNote({ project_id: '1', merge_request_iid: 2, note: 'hi', position, resolve_discussion: true });
      expect(c.post).toHaveBeenCalledWith('/projects/1/merge_requests/2/draft_notes', {
        note: 'hi',
        resolve_discussion: true,
        position: { ...position, position_type: 'text' },
      });
    });

    it('deletes a draft note', async () => {
      c.delete.mockResolvedValue({ status: 204 });
      const res = await h.deleteMRDraftNote({ project_id: '1', merge_request_iid: 2, draft_note_id: 7 });
      expect(c.delete).toHaveBeenCalledWith('/projects/1/merge_requests/2/draft_notes/7');
      expect(res.content[0].text).toContain('Draft note 7 deleted');
    });
  });

  describe('submitMRReview', () => {
    it('publishes with requested_changes and reports actual state', async () => {
      c.post.mockResolvedValue('');
      c.get.mockImplementation(async (url: string) => (url === '/user' ? { id: 10 } : []));
      c.getWithHeaders.mockResolvedValue({ data: [{ user: { id: 10 }, state: 'requested_changes' }], headers: {} });
      const res = await h.submitMRReview({ project_id: '1', merge_request_iid: 2, reviewer_state: 'requested_changes', note: 'Please fix' });
      expect(c.post).toHaveBeenCalledWith('/projects/1/merge_requests/2/draft_notes/bulk_publish', {
        reviewer_state: 'requested_changes',
        note: 'Please fix',
      });
      const out = JSON.parse(res.content[0].text);
      expect(out.actual_reviewer_state).toBe('requested_changes');
      expect(out.warning).toBeUndefined();
    });

    it('warns when GitLab downgrades the state', async () => {
      c.post.mockResolvedValue('');
      c.get.mockImplementation(async (url: string) => (url === '/user' ? { id: 10 } : []));
      c.getWithHeaders.mockResolvedValue({ data: [{ user: { id: 10 }, state: 'reviewed' }], headers: {} });
      const res = await h.submitMRReview({ project_id: '1', merge_request_iid: 2, reviewer_state: 'requested_changes' });
      expect(JSON.parse(res.content[0].text).warning).toContain('reviewed');
    });

    it('notes when caller is not a reviewer', async () => {
      c.post.mockResolvedValue('');
      c.get.mockImplementation(async (url: string) => (url === '/user' ? { id: 10 } : []));
      c.getWithHeaders.mockResolvedValue({ data: [{ user: { id: 99 }, state: 'unreviewed' }], headers: {} });
      const res = await h.submitMRReview({ project_id: '1', merge_request_iid: 2, reviewer_state: 'reviewed' });
      expect(JSON.parse(res.content[0].text).note).toContain('not a reviewer');
    });

    it('follows reviewer pagination to find the caller', async () => {
      c.post.mockResolvedValue('');
      c.get.mockImplementation(async (url: string) => (url === '/user' ? { id: 10 } : []));
      c.getWithHeaders
        .mockResolvedValueOnce({ data: [{ user: { id: 1 }, state: 'unreviewed' }], headers: { 'x-next-page': '2' } })
        .mockResolvedValueOnce({ data: [{ user: { id: 10 }, state: 'reviewed' }], headers: { 'x-next-page': '' } });
      const res = await h.submitMRReview({ project_id: '1', merge_request_iid: 2, reviewer_state: 'reviewed' });
      expect(c.getWithHeaders).toHaveBeenLastCalledWith('/projects/1/merge_requests/2/reviewers?per_page=100&page=2');
      expect(JSON.parse(res.content[0].text).actual_reviewer_state).toBe('reviewed');
    });

    it('reports drafts left unpublished', async () => {
      c.post.mockResolvedValue('');
      c.get.mockImplementation(async (url: string) => (url === '/user' ? { id: 10 } : [{ id: 1 }, { id: 2 }]));
      c.getWithHeaders.mockResolvedValue({ data: [{ user: { id: 10 }, state: 'reviewed' }], headers: {} });
      const out = JSON.parse((await h.submitMRReview({ project_id: '1', merge_request_iid: 2 })).content[0].text);
      expect(out.published).toBe(false);
      expect(out.unpublished_draft_notes).toBe(2);
    });

    it('reports when verification fails', async () => {
      c.post.mockResolvedValue('');
      c.get.mockImplementation(async (url: string) => {
        if (url === '/user') throw new Error('403');
        return [];
      });
      const out = JSON.parse(
        (await h.submitMRReview({ project_id: '1', merge_request_iid: 2, reviewer_state: 'reviewed' })).content[0].text
      );
      expect(out.note).toContain('may not have been applied');
    });

    it('rejects invalid reviewer_state', async () => {
      await expect(
        h.submitMRReview({ project_id: '1', merge_request_iid: 2, reviewer_state: 'approved' as any })
      ).rejects.toThrow('Invalid reviewer_state');
      expect(c.post).not.toHaveBeenCalled();
    });
  });

  describe('listMRReviewers', () => {
    it('returns reviewers with pagination info', async () => {
      c.getWithHeaders.mockResolvedValue({
        data: [{ user: { id: 1 }, state: 'unreviewed' }],
        headers: { 'x-page': '1', 'x-next-page': '2', 'x-total': '30' },
      });
      const res = await h.listMRReviewers({ project_id: '1', merge_request_iid: 2, per_page: 20 });
      expect(c.getWithHeaders).toHaveBeenCalledWith('/projects/1/merge_requests/2/reviewers?per_page=20');
      const out = JSON.parse(res.content[0].text);
      expect(out.pagination).toEqual({ page: 1, next_page: 2, total: 30 });
    });
  });

  describe('rerequestMRReview', () => {
    it('calls the GraphQL mutation with path and gid', async () => {
      c.graphql.mockResolvedValue({ mergeRequestReviewerRereview: { errors: [] } });
      await h.rerequestMRReview({ project_id: 'group/proj', merge_request_iid: 4, user_id: 12 });
      expect(c.graphql).toHaveBeenCalledWith(expect.stringContaining('mergeRequestReviewerRereview'), {
        projectPath: 'group/proj',
        iid: '4',
        userId: 'gid://gitlab/User/12',
      });
    });

    it('resolves numeric project id and username', async () => {
      c.get.mockImplementation(async (url: string) =>
        url.startsWith('/users') ? [{ id: 33 }] : { path_with_namespace: 'g/p' }
      );
      c.graphql.mockResolvedValue({ mergeRequestReviewerRereview: { errors: [] } });
      await h.rerequestMRReview({ project_id: '123', merge_request_iid: 4, username: 'bob' });
      expect(c.get).toHaveBeenCalledWith('/users?username=bob');
      expect(c.get).toHaveBeenCalledWith('/projects/123');
      expect(c.graphql.mock.calls[0][1]).toEqual({ projectPath: 'g/p', iid: '4', userId: 'gid://gitlab/User/33' });
    });

    it('decodes URL-encoded project path', async () => {
      c.graphql.mockResolvedValue({ mergeRequestReviewerRereview: { errors: [] } });
      await h.rerequestMRReview({ project_id: 'group%2Fproj', merge_request_iid: 4, user_id: 1 });
      expect(c.graphql.mock.calls[0][1].projectPath).toBe('group/proj');
    });

    it('rejects non-positive user_id', async () => {
      await expect(h.rerequestMRReview({ project_id: 'g/p', merge_request_iid: 1, user_id: -3 })).rejects.toThrow('positive integer');
    });

    it('requires exactly one of user_id/username', async () => {
      await expect(h.rerequestMRReview({ project_id: '1', merge_request_iid: 1 })).rejects.toThrow('exactly one');
      await expect(
        h.rerequestMRReview({ project_id: '1', merge_request_iid: 1, user_id: 1, username: 'x' })
      ).rejects.toThrow('exactly one');
    });

    it('errors on unknown username', async () => {
      c.get.mockResolvedValue([]);
      await expect(h.rerequestMRReview({ project_id: 'g/p', merge_request_iid: 1, username: 'ghost' })).rejects.toThrow('not found');
    });

    it('surfaces mutation payload errors', async () => {
      c.graphql.mockResolvedValue({ mergeRequestReviewerRereview: { errors: ['Reviewer not found'] } });
      await expect(h.rerequestMRReview({ project_id: 'g/p', merge_request_iid: 1, user_id: 5 })).rejects.toThrow('Reviewer not found');
    });

    it('handles null mutation payload', async () => {
      c.graphql.mockResolvedValue({ mergeRequestReviewerRereview: null });
      await expect(h.rerequestMRReview({ project_id: 'g/p', merge_request_iid: 1, user_id: 5 })).rejects.toThrow('lack permission');
    });
  });
});
