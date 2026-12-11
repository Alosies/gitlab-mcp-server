import { Tool } from '@modelcontextprotocol/sdk/types.js';

export const mergeRequestTools: Tool[] = [
  {
    name: 'list_merge_requests',
    description: 'List merge requests in a project',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        state: {
          type: 'string',
          enum: ['opened', 'closed', 'merged', 'all'],
          description: 'Filter by merge request state',
          default: 'opened',
        },
        target_branch: {
          type: 'string',
          description: 'Filter by target branch',
        },
        source_branch: {
          type: 'string',
          description: 'Filter by source branch',
        },
        assignee_id: {
          type: 'number',
          description: 'Filter by assignee user ID',
        },
        author_id: {
          type: 'number',
          description: 'Filter by author user ID',
        },
        reviewer_id: {
          type: 'number',
          description: 'Filter by reviewer user ID',
        },
        reviewer_username: {
          type: 'string',
          description: 'Filter by reviewer username',
        },
        search: {
          type: 'string',
          description: 'Search merge requests by title and description',
        },
        scope: {
          type: 'string',
          enum: ['created_by_me', 'assigned_to_me', 'all'],
          description: 'Return merge requests with the given scope (optional)',
        },
        per_page: {
          type: 'number',
          description: 'Number of results per page (max 100)',
          maximum: 100,
          default: 20,
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'get_merge_request',
    description: 'Get details of a merge request. Either merge_request_iid or source_branch must be provided.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        source_branch: {
          type: 'string',
          description: 'Source branch name (alternative to merge_request_iid)',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'get_merge_request_diffs',
    description: 'Get the changes/diffs of a merge request. Either merge_request_iid or source_branch must be provided.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        source_branch: {
          type: 'string',
          description: 'Source branch name (alternative to merge_request_iid)',
        },
        view: {
          type: 'string',
          enum: ['inline', 'parallel'],
          description: 'Diff view type',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'list_merge_request_diffs',
    description: 'List merge request diffs with pagination support. Either merge_request_iid or source_branch must be provided.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        source_branch: {
          type: 'string',
          description: 'Source branch name (alternative to merge_request_iid)',
        },
        page: {
          type: 'number',
          description: 'Page number for pagination (default: 1)',
        },
        per_page: {
          type: 'number',
          description: 'Number of items per page (max: 100, default: 20)',
          maximum: 100,
        },
        unidiff: {
          type: 'boolean',
          description: 'Present diffs in unified diff format (GitLab 16.5+)',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'get_branch_diffs',
    description: 'Get the changes/diffs between two branches or commits in a GitLab project',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        from: {
          type: 'string',
          description: 'The base branch or commit SHA to compare from',
        },
        to: {
          type: 'string',
          description: 'The target branch or commit SHA to compare to',
        },
        straight: {
          type: 'boolean',
          description: 'Comparison method: false for "..." (default), true for "--"',
        },
      },
      required: ['project_id', 'from', 'to'],
    },
  },
  {
    name: 'create_merge_request',
    description: 'Create a new merge request',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        title: {
          type: 'string',
          description: 'Merge request title',
        },
        source_branch: {
          type: 'string',
          description: 'Source branch name',
        },
        target_branch: {
          type: 'string',
          description: 'Target branch name',
        },
        target_project_id: {
          type: 'string',
          description: 'The target project ID when creating a merge request from a fork to an upstream project',
        },
        description: {
          type: 'string',
          description: 'Merge request description',
        },
        assignee_ids: {
          type: 'array',
          items: { type: 'number' },
          description: 'Array of user IDs to assign',
        },
        reviewer_ids: {
          type: 'array',
          items: { type: 'number' },
          description: 'Array of user IDs to review',
        },
        labels: {
          type: 'string',
          description: 'Comma-separated list of labels',
        },
        milestone_id: {
          type: 'number',
          description: 'Milestone ID',
        },
      },
      required: ['project_id', 'title', 'source_branch', 'target_branch'],
    },
  },
  {
    name: 'update_merge_request',
    description: 'Update an existing merge request. Either merge_request_iid or source_branch must be provided.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        source_branch: {
          type: 'string',
          description: 'Source branch name (alternative to merge_request_iid)',
        },
        title: {
          type: 'string',
          description: 'Update merge request title',
        },
        description: {
          type: 'string',
          description: 'Update merge request description (max 1,048,576 characters)',
        },
        state_event: {
          type: 'string',
          enum: ['close', 'reopen'],
          description: 'Change the state (close or reopen the MR)',
        },
        target_branch: {
          type: 'string',
          description: 'Change the target branch',
        },
        assignee_id: {
          type: 'number',
          description: 'Assign a user to the merge request (use 0 to unassign)',
        },
        assignee_ids: {
          type: 'array',
          items: { type: 'number' },
          description: 'Assign multiple users to the merge request',
        },
        reviewer_ids: {
          type: 'array',
          items: { type: 'number' },
          description: 'Set reviewers for the merge request',
        },
        milestone_id: {
          type: 'number',
          description: 'Assign a milestone (use 0 to remove)',
        },
        labels: {
          type: 'string',
          description: 'Update labels (comma-separated)',
        },
        remove_source_branch: {
          type: 'boolean',
          description: 'Flag to remove source branch after merging',
        },
        squash: {
          type: 'boolean',
          description: 'Toggle squash commits on merge',
        },
        allow_collaboration: {
          type: 'boolean',
          description: 'Allow commits from members who can merge',
        },
        merge_when_pipeline_succeeds: {
          type: 'boolean',
          description: 'Set MR to merge when pipeline succeeds',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'list_mr_notes',
    description: 'List all notes (comments) on a merge request',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        sort: {
          type: 'string',
          enum: ['asc', 'desc'],
          description: 'Sort order (asc or desc)',
          default: 'desc',
        },
        order_by: {
          type: 'string',
          enum: ['created_at', 'updated_at'],
          description: 'Field to order by',
          default: 'created_at',
        },
        page: {
          type: 'number',
          description: 'Page number for pagination (default: 1)',
          minimum: 1,
          default: 1,
        },
        per_page: {
          type: 'number',
          description: 'Number of results per page (max 100)',
          maximum: 100,
          default: 20,
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'list_mr_discussions',
    description:
      'List discussions (threaded comments including inline code comments) on a merge request. Use unresolved_only=true to fetch only unresolved discussions (saves tokens).',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        unresolved_only: {
          type: 'boolean',
          description:
            'If true, fetches all discussions and returns only unresolved ones. This reduces tokens sent to the LLM by filtering server-side.',
          default: false,
        },
        page: {
          type: 'number',
          description:
            'Page number for pagination (default: 1). Ignored when unresolved_only=true (fetches all pages).',
          minimum: 1,
          default: 1,
        },
        per_page: {
          type: 'number',
          description: 'Number of results per page (max 100)',
          maximum: 100,
          default: 20,
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'create_mr_note',
    description:
      'Add a new top-level comment to a merge request. Supports embedding images/files via attachments parameter.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        body: {
          type: 'string',
          description:
            'The content of the comment (supports Markdown). Use {{placeholderName}} syntax to embed attachments.',
        },
        attachments: {
          type: 'object',
          description:
            'Map of placeholder names to local file paths. Each file is uploaded and {{placeholderName}} in body is replaced with the GitLab markdown. Example: {"screenshot": "/tmp/screenshot.png"} replaces {{screenshot}} with ![screenshot](/uploads/...)',
          additionalProperties: {
            type: 'string',
          },
        },
      },
      required: ['project_id', 'merge_request_iid', 'body'],
    },
  },
  {
    name: 'create_mr_discussion',
    description:
      'Create a new discussion on a merge request. Can be a general discussion or an inline comment on the diff. Supports embedding images/files via attachments parameter.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        body: {
          type: 'string',
          description:
            'The content of the discussion (supports Markdown). Use {{placeholderName}} syntax to embed attachments.',
        },
        attachments: {
          type: 'object',
          description:
            'Map of placeholder names to local file paths. Each file is uploaded and {{placeholderName}} in body is replaced with the GitLab markdown. Example: {"screenshot": "/tmp/screenshot.png"} replaces {{screenshot}} with ![screenshot](/uploads/...)',
          additionalProperties: {
            type: 'string',
          },
        },
        position: {
          type: 'object',
          description:
            'Position for inline/diff comments. Required fields: base_sha, start_sha, head_sha, old_path, new_path. Use new_line for additions, old_line for deletions, both for context lines.',
          properties: {
            base_sha: {
              type: 'string',
              description: 'Base commit SHA (merge request target branch HEAD)',
            },
            start_sha: {
              type: 'string',
              description:
                'SHA of the commit when the MR was created (typically same as base_sha)',
            },
            head_sha: {
              type: 'string',
              description: 'HEAD commit SHA of the merge request source branch',
            },
            old_path: {
              type: 'string',
              description:
                'File path before the change (use same as new_path for new files)',
            },
            new_path: {
              type: 'string',
              description: 'File path after the change',
            },
            position_type: {
              type: 'string',
              enum: ['text'],
              description: 'Type of position (text for code comments)',
              default: 'text',
            },
            old_line: {
              type: 'number',
              description:
                'Line number in old version (for deleted lines or context)',
            },
            new_line: {
              type: 'number',
              description:
                'Line number in new version (for added lines or context)',
            },
          },
          required: ['base_sha', 'start_sha', 'head_sha', 'old_path', 'new_path'],
        },
      },
      required: ['project_id', 'merge_request_iid', 'body'],
    },
  },
  {
    name: 'reply_to_mr_discussion',
    description: 'Reply to an existing discussion thread on a merge request',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        discussion_id: {
          type: 'string',
          description: 'The ID of the discussion to reply to',
        },
        body: {
          type: 'string',
          description: 'The content of the reply (supports Markdown)',
        },
      },
      required: ['project_id', 'merge_request_iid', 'discussion_id', 'body'],
    },
  },
  {
    name: 'resolve_mr_discussion',
    description: 'Mark a discussion on a merge request as resolved',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        discussion_id: {
          type: 'string',
          description: 'The ID of the discussion to resolve',
        },
      },
      required: ['project_id', 'merge_request_iid', 'discussion_id'],
    },
  },
  {
    name: 'unresolve_mr_discussion',
    description: 'Mark a discussion on a merge request as unresolved',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        discussion_id: {
          type: 'string',
          description: 'The ID of the discussion to unresolve',
        },
      },
      required: ['project_id', 'merge_request_iid', 'discussion_id'],
    },
  },
  {
    name: 'update_mr_discussion_note',
    description: 'Modify an existing merge request discussion note',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        discussion_id: {
          type: 'string',
          description: 'The ID of the discussion',
        },
        note_id: {
          type: 'number',
          description: 'The ID of the note to update',
        },
        body: {
          type: 'string',
          description: 'The new content of the note (supports Markdown)',
        },
      },
      required: ['project_id', 'merge_request_iid', 'discussion_id', 'note_id', 'body'],
    },
  },
  {
    name: 'create_mr_discussion_note',
    description: 'Add a new note to an existing merge request discussion thread',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        discussion_id: {
          type: 'string',
          description: 'The ID of the discussion to add the note to',
        },
        body: {
          type: 'string',
          description: 'The content of the note (supports Markdown)',
        },
      },
      required: ['project_id', 'merge_request_iid', 'discussion_id', 'body'],
    },
  },
  {
    name: 'delete_mr_discussion_note',
    description: 'Delete a note from a merge request discussion',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        discussion_id: {
          type: 'string',
          description: 'The ID of the discussion',
        },
        note_id: {
          type: 'number',
          description: 'The ID of the note to delete',
        },
      },
      required: ['project_id', 'merge_request_iid', 'discussion_id', 'note_id'],
    },
  },
  {
    name: 'mark_mr_as_draft',
    description:
      'Mark a merge request as draft (work in progress, not ready for review)',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'mark_mr_as_ready',
    description:
      'Mark a merge request as ready (remove draft status, ready for review)',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'list_mr_templates',
    description:
      'List available merge request description templates in a project',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'get_mr_template',
    description: 'Get a specific merge request description template by name',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        name: {
          type: 'string',
          description: 'Template name (without .md extension)',
        },
      },
      required: ['project_id', 'name'],
    },
  },
  {
    name: 'delete_mr_note',
    description: 'Delete a top-level note (comment) from a merge request',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        note_id: {
          type: 'number',
          description: 'The ID of the note to delete',
        },
      },
      required: ['project_id', 'merge_request_iid', 'note_id'],
    },
  },
  {
    name: 'update_mr_note',
    description:
      'Update the content of an existing top-level note (comment) on a merge request. Supports embedding images/files via attachments parameter.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        note_id: {
          type: 'number',
          description: 'The ID of the note to update',
        },
        body: {
          type: 'string',
          description:
            'New content for the note (supports Markdown). Use {{placeholderName}} syntax to embed attachments.',
        },
        attachments: {
          type: 'object',
          description:
            'Map of placeholder names to local file paths. Each file is uploaded and {{placeholderName}} in body is replaced with the GitLab markdown. Example: {"screenshot": "/tmp/screenshot.png"} replaces {{screenshot}} with ![screenshot](/uploads/...)',
          additionalProperties: {
            type: 'string',
          },
        },
      },
      required: ['project_id', 'merge_request_iid', 'note_id', 'body'],
    },
  },
  {
    name: 'update_mr_labels',
    description: 'Add or remove labels from a merge request. More convenient than update_merge_request for label-only changes.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        add_labels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Labels to add to the merge request',
        },
        remove_labels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Labels to remove from the merge request',
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'get_mr_approvals',
    description: 'Get the approval status of a merge request, including who has approved, how many approvals are needed, and approval rules.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'approve_mr',
    description: 'Approve a merge request. The authenticated user must have permission to approve.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
        sha: {
          type: 'string',
          description: 'SHA of the HEAD commit. Approval fails if this does not match the current HEAD.',
        },
        approval_password: {
          type: 'string',
          description: 'Current password of the authenticated user. Required if "Require user re-authentication" is enabled.',
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'unapprove_mr',
    description: 'Remove your approval from a merge request.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'Project ID or path',
        },
        merge_request_iid: {
          type: 'number',
          description: 'Merge request internal ID',
        },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'merge_merge_request',
    description:
      'Merge (accept) a merge request, optionally with a custom merge commit message and/or squash. With auto_merge=true the MR is set to merge automatically once the pipeline succeeds; note that if no pipeline/auto-merge strategy applies and the MR is mergeable, GitLab merges immediately. On failure GitLab returns 405 (not mergeable), 409 (sha mismatch) or 422 with a reason.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Project ID or path' },
        merge_request_iid: { type: 'number', description: 'Merge request internal ID' },
        merge_commit_message: { type: 'string', description: 'Custom merge commit message' },
        squash_commit_message: { type: 'string', description: 'Custom squash commit message (used when squashing)' },
        squash: { type: 'boolean', description: 'Squash commits into a single commit on merge' },
        should_remove_source_branch: { type: 'boolean', description: 'Delete the source branch after merging' },
        sha: { type: 'string', description: 'If set, merge only if the source branch HEAD matches this SHA (recommended to avoid merging unreviewed commits)' },
        auto_merge: { type: 'boolean', description: 'Merge automatically when the pipeline succeeds. WARNING: merges immediately if no pipeline is running and the MR is mergeable.' },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'list_mr_draft_notes',
    description:
      "List the authenticated user's pending (unpublished) draft review comments on a merge request. These are what submit_mr_review will publish.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Project ID or path' },
        merge_request_iid: { type: 'number', description: 'Merge request internal ID' },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'create_mr_draft_note',
    description:
      'Add a pending draft review comment to a merge request (not visible to others until submit_mr_review publishes it). Creating the first draft starts a review, which shows you as "Reviewing" (review_started) if you are a reviewer on the MR.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Project ID or path' },
        merge_request_iid: { type: 'number', description: 'Merge request internal ID' },
        note: { type: 'string', description: 'Comment body (Markdown)' },
        in_reply_to_discussion_id: { type: 'string', description: 'Discussion ID to reply to' },
        commit_id: { type: 'string', description: 'SHA of a commit to associate the draft note with' },
        resolve_discussion: { type: 'boolean', description: 'Resolve the discussion being replied to when published' },
        position: {
          type: 'object',
          description:
            'Position for an inline diff comment. Required: base_sha, start_sha, head_sha, old_path, new_path. Use new_line for added lines, old_line for removed lines, both for unchanged context lines.',
          properties: {
            base_sha: { type: 'string', description: 'Base commit SHA' },
            start_sha: { type: 'string', description: 'Start commit SHA' },
            head_sha: { type: 'string', description: 'HEAD commit SHA of the source branch' },
            old_path: { type: 'string', description: 'File path before the change' },
            new_path: { type: 'string', description: 'File path after the change' },
            position_type: { type: 'string', enum: ['text'], default: 'text' },
            old_line: { type: 'number', description: 'Line in old version' },
            new_line: { type: 'number', description: 'Line in new version' },
          },
          required: ['base_sha', 'start_sha', 'head_sha', 'old_path', 'new_path'],
        },
      },
      required: ['project_id', 'merge_request_iid', 'note'],
    },
  },
  {
    name: 'delete_mr_draft_note',
    description: 'Delete one of your pending draft review comments on a merge request.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Project ID or path' },
        merge_request_iid: { type: 'number', description: 'Merge request internal ID' },
        draft_note_id: { type: 'number', description: 'ID of the draft note' },
      },
      required: ['project_id', 'merge_request_iid', 'draft_note_id'],
    },
  },
  {
    name: 'submit_mr_review',
    description:
      'Submit your review: publishes ALL your pending draft comments on the MR and optionally sets your reviewer state to "requested_changes" (Changes requested) or "reviewed". Does not approve; use approve_mr for that. GitLab may downgrade requested_changes to reviewed if you lack permission; the result reports your actual state afterwards. Requires a recent GitLab version (reviewer_state/note on bulk publish).',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Project ID or path' },
        merge_request_iid: { type: 'number', description: 'Merge request internal ID' },
        reviewer_state: {
          type: 'string',
          enum: ['requested_changes', 'reviewed'],
          description: 'Review state to set after publishing',
        },
        note: { type: 'string', description: 'Optional review summary comment' },
        internal: { type: 'boolean', description: 'Make the summary comment internal' },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'list_mr_reviewers',
    description:
      'List reviewers of a merge request with their review state (e.g. unreviewed, review_started, reviewed, requested_changes, approved). Note: user.state is the account state, not the review state.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Project ID or path' },
        merge_request_iid: { type: 'number', description: 'Merge request internal ID' },
        page: { type: 'number', description: 'Page number (default 1)' },
        per_page: { type: 'number', description: 'Results per page (default 20, max 100)' },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
  {
    name: 'rerequest_mr_review',
    description:
      'Re-request a review from an existing reviewer of the merge request (uses GitLab GraphQL). Resets their review state, removes their existing approval and notifies them. Provide exactly one of user_id or username. Requires a token with api scope.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Project ID or path' },
        merge_request_iid: { type: 'number', description: 'Merge request internal ID' },
        user_id: { type: 'number', description: 'Reviewer user ID' },
        username: { type: 'string', description: 'Reviewer username' },
      },
      required: ['project_id', 'merge_request_iid'],
    },
  },
];
