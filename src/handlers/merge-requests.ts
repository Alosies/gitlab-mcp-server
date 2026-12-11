import type { GitLabClient } from "../client.js";
import type {
  ListMergeRequestsParams,
  GetMergeRequestParams,
  CreateMergeRequestParams,
  UpdateMergeRequestParams,
  GetMergeRequestDiffsParams,
  ListMergeRequestDiffsParams,
  GetBranchDiffsParams,
  ListMRNotesParams,
  ListMRDiscussionsParams,
  CreateMRNoteParams,
  CreateMRDiscussionParams,
  ReplyToMRDiscussionParams,
  ResolveMRDiscussionParams,
  UpdateMRDiscussionNoteParams,
  CreateMRDiscussionNoteParams,
  DeleteMRDiscussionNoteParams,
  MarkMRAsDraftParams,
  MarkMRAsReadyParams,
  ListMRTemplatesParams,
  GetMRTemplateParams,
  DeleteMRNoteParams,
  UpdateMRNoteParams,
  UpdateMRLabelsParams,
  GetMRApprovalsParams,
  ApproveMRParams,
  UnapproveMRParams,
  MergeMergeRequestParams, ListMRDraftNotesParams, CreateMRDraftNoteParams, DeleteMRDraftNoteParams, SubmitMRReviewParams, ListMRReviewersParams, RerequestMRReviewParams,
  GitLabMergeRequest,
} from "../types.js";

export class MergeRequestHandlers {
  constructor(private client: GitLabClient) {}

  /**
   * Helper method to process attachments in body text.
   * Uploads each file and replaces {{placeholderName}} with the GitLab markdown.
   * @param projectId - The project ID or path
   * @param body - The body text containing {{placeholder}} references
   * @param attachments - Map of placeholder names to file paths
   * @returns The body with placeholders replaced by uploaded file markdown
   */
  private async processAttachments(
    projectId: string,
    body: string,
    attachments?: Record<string, string>
  ): Promise<string> {
    if (!attachments || Object.keys(attachments).length === 0) {
      return body;
    }

    let processedBody = body;

    for (const [placeholderName, filePath] of Object.entries(attachments)) {
      // Upload the file
      const uploadResult = await this.client.uploadFile(
        `/projects/${encodeURIComponent(projectId)}/uploads`,
        filePath
      );

      // Replace {{placeholderName}} with the markdown from GitLab
      const placeholder = `{{${placeholderName}}}`;
      processedBody = processedBody.replace(
        new RegExp(placeholder.replace(/[{}]/g, '\\$&'), 'g'),
        uploadResult.markdown
      );
    }

    return processedBody;
  }

  /**
   * Helper method to resolve merge request IID from source branch name
   */
  private async resolveMergeRequestIid(
    projectId: string,
    mergeRequestIid?: number,
    sourceBranch?: string
  ): Promise<number> {
    if (mergeRequestIid) {
      return mergeRequestIid;
    }

    if (!sourceBranch) {
      throw new Error(
        "Either merge_request_iid or source_branch must be provided"
      );
    }

    // Find MR by source branch
    const mrs = (await this.client.get(
      `/projects/${encodeURIComponent(
        projectId
      )}/merge_requests?source_branch=${encodeURIComponent(
        sourceBranch
      )}&state=opened&per_page=1`
    )) as GitLabMergeRequest[];

    if (!mrs || mrs.length === 0) {
      // Try all states if no open MR found
      const allMrs = (await this.client.get(
        `/projects/${encodeURIComponent(
          projectId
        )}/merge_requests?source_branch=${encodeURIComponent(
          sourceBranch
        )}&per_page=1`
      )) as GitLabMergeRequest[];

      if (!allMrs || allMrs.length === 0) {
        throw new Error(
          `No merge request found for source branch: ${sourceBranch}`
        );
      }

      return allMrs[0].iid;
    }

    return mrs[0].iid;
  }

  async listMergeRequests(args: ListMergeRequestsParams) {
    const params = new URLSearchParams();

    if (args.state) params.append("state", args.state);
    if (args.target_branch) params.append("target_branch", args.target_branch);
    if (args.source_branch) params.append("source_branch", args.source_branch);
    if (args.assignee_id)
      params.append("assignee_id", String(args.assignee_id));
    if (args.author_id) params.append("author_id", String(args.author_id));
    if (args.reviewer_id)
      params.append("reviewer_id", String(args.reviewer_id));
    if (args.reviewer_username)
      params.append("reviewer_username", args.reviewer_username);
    if (args.search) params.append("search", args.search);
    // Only add scope if explicitly provided by user
    if (args.scope) params.append("scope", args.scope);
    params.append("per_page", String(args.per_page || 20));

    const data = await this.client.get(
      `/projects/${encodeURIComponent(
        args.project_id
      )}/merge_requests?${params.toString()}`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async getMergeRequest(args: GetMergeRequestParams) {
    const mergeRequestIid = await this.resolveMergeRequestIid(
      args.project_id,
      args.merge_request_iid,
      args.source_branch
    );

    const data = await this.client.get(
      `/projects/${encodeURIComponent(
        args.project_id
      )}/merge_requests/${mergeRequestIid}`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async getMergeRequestDiffs(args: GetMergeRequestDiffsParams) {
    const mergeRequestIid = await this.resolveMergeRequestIid(
      args.project_id,
      args.merge_request_iid,
      args.source_branch
    );

    const params = new URLSearchParams();
    if (args.view) params.append("view", args.view);

    const queryString = params.toString();
    const url = `/projects/${encodeURIComponent(
      args.project_id
    )}/merge_requests/${mergeRequestIid}/changes${
      queryString ? `?${queryString}` : ""
    }`;

    const data = await this.client.get(url);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async listMergeRequestDiffs(args: ListMergeRequestDiffsParams) {
    const mergeRequestIid = await this.resolveMergeRequestIid(
      args.project_id,
      args.merge_request_iid,
      args.source_branch
    );

    const params = new URLSearchParams();
    if (args.page) params.append("page", String(args.page));
    if (args.per_page) params.append("per_page", String(args.per_page));
    if (args.unidiff !== undefined)
      params.append("unidiff", String(args.unidiff));

    const queryString = params.toString();
    const url = `/projects/${encodeURIComponent(
      args.project_id
    )}/merge_requests/${mergeRequestIid}/diffs${
      queryString ? `?${queryString}` : ""
    }`;

    const data = await this.client.get(url);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async getBranchDiffs(args: GetBranchDiffsParams) {
    const params = new URLSearchParams();
    params.append("from", args.from);
    params.append("to", args.to);
    if (args.straight !== undefined)
      params.append("straight", String(args.straight));

    const url = `/projects/${encodeURIComponent(
      args.project_id
    )}/repository/compare?${params.toString()}`;

    const data = await this.client.get(url);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async createMergeRequest(args: CreateMergeRequestParams) {
    const requestData: any = {
      title: args.title,
      source_branch: args.source_branch,
      target_branch: args.target_branch,
    };

    if (args.target_project_id) {
      requestData.target_project_id = args.target_project_id;
    }

    if (args.description) {
      requestData.description = args.description;
    }

    if (args.assignee_ids) requestData.assignee_ids = args.assignee_ids;
    if (args.reviewer_ids) requestData.reviewer_ids = args.reviewer_ids;
    if (args.labels) requestData.labels = args.labels;
    if (args.milestone_id) requestData.milestone_id = args.milestone_id;

    const data = await this.client.post(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests`,
      requestData
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async updateMergeRequest(args: UpdateMergeRequestParams) {
    const mergeRequestIid = await this.resolveMergeRequestIid(
      args.project_id,
      args.merge_request_iid,
      args.source_branch
    );

    const requestData: any = {};

    // Only include provided parameters
    if (args.title !== undefined) requestData.title = args.title;
    if (args.description !== undefined)
      requestData.description = args.description;
    if (args.state_event !== undefined)
      requestData.state_event = args.state_event;
    if (args.target_branch !== undefined)
      requestData.target_branch = args.target_branch;
    if (args.assignee_id !== undefined)
      requestData.assignee_id = args.assignee_id;
    if (args.assignee_ids !== undefined)
      requestData.assignee_ids = args.assignee_ids;
    if (args.reviewer_ids !== undefined)
      requestData.reviewer_ids = args.reviewer_ids;
    if (args.milestone_id !== undefined)
      requestData.milestone_id = args.milestone_id;
    if (args.labels !== undefined) requestData.labels = args.labels;
    if (args.remove_source_branch !== undefined)
      requestData.remove_source_branch = args.remove_source_branch;
    if (args.squash !== undefined) requestData.squash = args.squash;
    if (args.allow_collaboration !== undefined)
      requestData.allow_collaboration = args.allow_collaboration;
    if (args.merge_when_pipeline_succeeds !== undefined)
      requestData.merge_when_pipeline_succeeds =
        args.merge_when_pipeline_succeeds;

    const data = await this.client.put(
      `/projects/${encodeURIComponent(
        args.project_id
      )}/merge_requests/${mergeRequestIid}`,
      requestData
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async listMRNotes(args: ListMRNotesParams) {
    const params = new URLSearchParams();

    if (args.sort) params.append("sort", args.sort);
    if (args.order_by) params.append("order_by", args.order_by);
    if (args.page) params.append("page", String(args.page));
    params.append("per_page", String(args.per_page || 20));

    const data = await this.client.get(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/notes?${params.toString()}`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async listMRDiscussions(args: ListMRDiscussionsParams) {
    const encodedProjectId = encodeURIComponent(args.project_id);
    const perPage = args.per_page || 20;

    // If unresolved_only is true, fetch all pages and filter
    if (args.unresolved_only) {
      const allDiscussions: any[] = [];
      let page = 1;
      let hasMore = true;

      // Fetch all pages (use max per_page for efficiency)
      while (hasMore) {
        const { data, headers } = await this.client.getWithHeaders(
          `/projects/${encodedProjectId}/merge_requests/${args.merge_request_iid}/discussions?per_page=100&page=${page}`
        );

        allDiscussions.push(...data);

        // Check if there are more pages
        const nextPage = headers['x-next-page'];
        hasMore = !!nextPage && nextPage !== '';
        page++;

        // Safety limit to prevent infinite loops
        if (page > 100) break;
      }

      // Filter to only unresolved discussions
      // A discussion is unresolved if it has resolvable notes and at least one is not resolved
      const unresolvedDiscussions = allDiscussions.filter((discussion) => {
        // Check if any note in the discussion is resolvable and not resolved
        const hasUnresolvedNotes = discussion.notes?.some(
          (note: any) => note.resolvable === true && note.resolved === false
        );
        return hasUnresolvedNotes;
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                discussions: unresolvedDiscussions,
                metadata: {
                  total_fetched: allDiscussions.length,
                  unresolved_count: unresolvedDiscussions.length,
                  filtered: true,
                },
              },
              null,
              2
            ),
          },
        ],
      };
    }

    // Normal pagination mode
    const params = new URLSearchParams();
    if (args.page) params.append("page", String(args.page));
    params.append("per_page", String(perPage));

    const data = await this.client.get(
      `/projects/${encodedProjectId}/merge_requests/${args.merge_request_iid}/discussions?${params.toString()}`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async createMRNote(args: CreateMRNoteParams) {
    // Process attachments if provided
    const processedBody = await this.processAttachments(
      args.project_id,
      args.body,
      args.attachments
    );

    const requestData = {
      body: processedBody,
    };

    const data = await this.client.post(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/notes`,
      requestData
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async createMRDiscussion(args: CreateMRDiscussionParams) {
    // Process attachments if provided
    const processedBody = await this.processAttachments(
      args.project_id,
      args.body,
      args.attachments
    );

    const requestData: Record<string, unknown> = {
      body: processedBody,
    };

    // Add position for inline/diff comments
    if (args.position) {
      requestData.position = {
        base_sha: args.position.base_sha,
        start_sha: args.position.start_sha,
        head_sha: args.position.head_sha,
        old_path: args.position.old_path,
        new_path: args.position.new_path,
        position_type: args.position.position_type || "text",
        ...(args.position.old_line !== undefined && {
          old_line: args.position.old_line,
        }),
        ...(args.position.new_line !== undefined && {
          new_line: args.position.new_line,
        }),
      };
    }

    const data = await this.client.post(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/discussions`,
      requestData
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async replyToMRDiscussion(args: ReplyToMRDiscussionParams) {
    const requestData = {
      body: args.body,
    };

    const data = await this.client.post(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/discussions/${args.discussion_id}/notes`,
      requestData
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async resolveMRDiscussion(args: ResolveMRDiscussionParams) {
    const data = await this.client.put(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/discussions/${args.discussion_id}`,
      { resolved: true }
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async unresolveMRDiscussion(args: ResolveMRDiscussionParams) {
    const data = await this.client.put(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/discussions/${args.discussion_id}`,
      { resolved: false }
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async updateMRDiscussionNote(args: UpdateMRDiscussionNoteParams) {
    const data = await this.client.put(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/discussions/${args.discussion_id}/notes/${args.note_id}`,
      { body: args.body }
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async createMRDiscussionNote(args: CreateMRDiscussionNoteParams) {
    const data = await this.client.post(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/discussions/${args.discussion_id}/notes`,
      { body: args.body }
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async deleteMRDiscussionNote(args: DeleteMRDiscussionNoteParams) {
    await this.client.delete(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/discussions/${args.discussion_id}/notes/${args.note_id}`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            { message: "Note deleted successfully" },
            null,
            2
          ),
        },
      ],
    };
  }

  async markMRAsDraft(args: MarkMRAsDraftParams) {
    // First get the current MR to check its title
    const mr = (await this.client.get(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }`
    )) as GitLabMergeRequest;

    // Check if already a draft
    if (mr.title.startsWith("Draft: ") || mr.title.startsWith("WIP: ")) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { message: "Merge request is already marked as draft", ...mr },
              null,
              2
            ),
          },
        ],
      };
    }

    // Update the title to add Draft: prefix
    const data = await this.client.put(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }`,
      { title: `Draft: ${mr.title}` }
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async markMRAsReady(args: MarkMRAsReadyParams) {
    // First get the current MR to check its title
    const mr = (await this.client.get(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }`
    )) as GitLabMergeRequest;

    // Check if it's a draft and remove the prefix
    let newTitle = mr.title;
    if (mr.title.startsWith("Draft: ")) {
      newTitle = mr.title.replace(/^Draft: /, "");
    } else if (mr.title.startsWith("WIP: ")) {
      newTitle = mr.title.replace(/^WIP: /, "");
    } else {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { message: "Merge request is already marked as ready", ...mr },
              null,
              2
            ),
          },
        ],
      };
    }

    // Update the title to remove the draft prefix
    const data = await this.client.put(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }`,
      { title: newTitle }
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async listMRTemplates(args: ListMRTemplatesParams) {
    const data = await this.client.get(
      `/projects/${encodeURIComponent(
        args.project_id
      )}/templates/merge_requests`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async getMRTemplate(args: GetMRTemplateParams) {
    const data = await this.client.get(
      `/projects/${encodeURIComponent(
        args.project_id
      )}/templates/merge_requests/${encodeURIComponent(args.name)}`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async deleteMRNote(args: DeleteMRNoteParams) {
    await this.client.delete(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/notes/${args.note_id}`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            { message: "Note deleted successfully" },
            null,
            2
          ),
        },
      ],
    };
  }

  async updateMRNote(args: UpdateMRNoteParams) {
    // Process attachments if provided
    const processedBody = await this.processAttachments(
      args.project_id,
      args.body,
      args.attachments
    );

    const data = await this.client.put(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/notes/${args.note_id}`,
      { body: processedBody }
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async updateMRLabels(args: UpdateMRLabelsParams) {
    const requestData: any = {};

    if (args.add_labels && args.add_labels.length > 0) {
      requestData.add_labels = args.add_labels.join(",");
    }
    if (args.remove_labels && args.remove_labels.length > 0) {
      requestData.remove_labels = args.remove_labels.join(",");
    }

    const data = await this.client.put(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }`,
      requestData
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async getMRApprovals(args: GetMRApprovalsParams) {
    const data = await this.client.get(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/approvals`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async approveMR(args: ApproveMRParams) {
    const requestData: any = {};

    if (args.sha) {
      requestData.sha = args.sha;
    }
    if (args.approval_password) {
      requestData.approval_password = args.approval_password;
    }

    const data = await this.client.post(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/approve`,
      Object.keys(requestData).length > 0 ? requestData : undefined
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async unapproveMR(args: UnapproveMRParams) {
    const data = await this.client.post(
      `/projects/${encodeURIComponent(args.project_id)}/merge_requests/${
        args.merge_request_iid
      }/unapprove`
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  private mrPath(projectId: string, iid: number): string {
    return `/projects/${encodeURIComponent(projectId)}/merge_requests/${iid}`;
  }

  private textResult(data: unknown) {
    return {
      content: [
        {
          type: "text",
          text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  async mergeMergeRequest(args: MergeMergeRequestParams) {
    const requestData: Record<string, unknown> = {};
    const passthrough = [
      "merge_commit_message",
      "squash_commit_message",
      "squash",
      "should_remove_source_branch",
      "sha",
    ] as const;
    for (const key of passthrough) {
      if (args[key] !== undefined) requestData[key] = args[key];
    }
    if (args.auto_merge !== undefined) {
      requestData.auto_merge = args.auto_merge;
      // GitLab < 17.11 only reads merge_when_pipeline_succeeds; without it an
      // auto-merge request would merge immediately on those versions.
      requestData.merge_when_pipeline_succeeds = args.auto_merge;
    }

    const data = await this.client.put(
      `${this.mrPath(args.project_id, args.merge_request_iid)}/merge`,
      requestData
    );
    return this.textResult(data);
  }

  async listMRDraftNotes(args: ListMRDraftNotesParams) {
    const data = await this.client.get(
      `${this.mrPath(args.project_id, args.merge_request_iid)}/draft_notes`
    );
    return this.textResult(data);
  }

  async createMRDraftNote(args: CreateMRDraftNoteParams) {
    const requestData: Record<string, unknown> = { note: args.note };
    for (const key of [
      "in_reply_to_discussion_id",
      "commit_id",
      "resolve_discussion",
    ] as const) {
      if (args[key] !== undefined) requestData[key] = args[key];
    }
    if (args.position) {
      requestData.position = {
        ...args.position,
        position_type: args.position.position_type || "text",
      };
    }
    const data = await this.client.post(
      `${this.mrPath(args.project_id, args.merge_request_iid)}/draft_notes`,
      requestData
    );
    return this.textResult(data);
  }

  async deleteMRDraftNote(args: DeleteMRDraftNoteParams) {
    await this.client.delete(
      `${this.mrPath(args.project_id, args.merge_request_iid)}/draft_notes/${
        args.draft_note_id
      }`
    );
    return this.textResult(
      `Draft note ${args.draft_note_id} deleted from merge request !${args.merge_request_iid}.`
    );
  }

  async submitMRReview(args: SubmitMRReviewParams) {
    if (
      args.reviewer_state !== undefined &&
      args.reviewer_state !== "requested_changes" &&
      args.reviewer_state !== "reviewed"
    ) {
      throw new Error(
        `Invalid reviewer_state "${args.reviewer_state}". Use "requested_changes" or "reviewed".`
      );
    }
    const requestData: Record<string, unknown> = {};
    for (const key of ["reviewer_state", "note", "internal"] as const) {
      if (args[key] !== undefined) requestData[key] = args[key];
    }

    const base = this.mrPath(args.project_id, args.merge_request_iid);
    // Returns 204 No Content on success
    await this.client.post(`${base}/draft_notes/bulk_publish`, requestData);

    // Verify what state actually resulted (GitLab may downgrade or ignore it)
    let actualState: string | null = null;
    let verifyNote: string | undefined;
    let unpublished: number | null = null;
    try {
      const remaining = await this.client.get(`${base}/draft_notes`);
      if (Array.isArray(remaining)) unpublished = remaining.length;
    } catch {
      /* best effort */
    }
    try {
      const me = await this.client.get(`/user`);
      if (me?.id === undefined || me?.id === null) {
        throw new Error("could not determine current user");
      }
      let mine: any;
      let page: string | undefined = "1";
      for (let i = 0; page && i < 50 && !mine; i++) {
        const { data, headers } = await this.client.getWithHeaders(
          `${base}/reviewers?per_page=100&page=${page}`
        );
        if (Array.isArray(data)) {
          mine = data.find((r: any) => r?.user?.id === me.id);
        }
        page = headers?.["x-next-page"] || undefined;
      }
      if (mine) {
        actualState = mine.state ?? null;
      } else {
        verifyNote =
          "You are not a reviewer on this merge request, so no reviewer state was recorded.";
      }
    } catch (e) {
      verifyNote = `Could not verify reviewer state (it may not have been applied): ${
        e instanceof Error ? e.message : String(e)
      }`;
    }

    return this.textResult({
      published: unpublished === null ? true : unpublished === 0,
      ...(unpublished !== null &&
        unpublished > 0 && {
          unpublished_draft_notes: unpublished,
          publish_warning: `${unpublished} draft note(s) were not published (possibly failed validation). Use list_mr_draft_notes to inspect.`,
        }),
      requested_reviewer_state: args.reviewer_state ?? null,
      actual_reviewer_state: actualState,
      ...(args.reviewer_state &&
        actualState &&
        actualState !== args.reviewer_state && {
          warning: `Requested "${args.reviewer_state}" but your reviewer state is "${actualState}". Your GitLab version or permissions may not support this.`,
        }),
      ...(verifyNote && { note: verifyNote }),
    });
  }

  async listMRReviewers(args: ListMRReviewersParams) {
    const params = new URLSearchParams();
    if (args.page !== undefined) params.append("page", String(args.page));
    if (args.per_page !== undefined)
      params.append("per_page", String(args.per_page));
    const qs = params.toString();
    const { data, headers } = await this.client.getWithHeaders(
      `${this.mrPath(args.project_id, args.merge_request_iid)}/reviewers${
        qs ? `?${qs}` : ""
      }`
    );
    const nextPage = headers?.["x-next-page"];
    return this.textResult({
      reviewers: data,
      pagination: {
        page: headers?.["x-page"] ? Number(headers["x-page"]) : args.page ?? 1,
        next_page: nextPage ? Number(nextPage) : null,
        total: headers?.["x-total"] ? Number(headers["x-total"]) : undefined,
      },
    });
  }

  async rerequestMRReview(args: RerequestMRReviewParams) {
    const hasId = args.user_id !== undefined && args.user_id !== null;
    const hasName = typeof args.username === "string" && args.username !== "";
    if (hasId === hasName) {
      throw new Error("Provide exactly one of user_id or username.");
    }

    let userId: number;
    if (hasId) {
      if (!Number.isInteger(args.user_id) || (args.user_id as number) <= 0) {
        throw new Error("user_id must be a positive integer.");
      }
      userId = args.user_id as number;
    } else {
      const users = await this.client.get(
        `/users?username=${encodeURIComponent(args.username as string)}`
      );
      if (!Array.isArray(users) || users.length === 0) {
        throw new Error(`User "${args.username}" not found.`);
      }
      userId = users[0].id;
    }

    // GraphQL needs the full project path, not a numeric ID
    let projectPath = String(args.project_id);
    try {
      projectPath = decodeURIComponent(projectPath);
    } catch {
      /* keep as-is */
    }
    if (/^\d+$/.test(projectPath)) {
      const project = await this.client.get(`/projects/${projectPath}`);
      projectPath = project.path_with_namespace;
    }

    const mutation = `mutation($projectPath: ID!, $iid: String!, $userId: UserID!) {
  mergeRequestReviewerRereview(input: { projectPath: $projectPath, iid: $iid, userId: $userId }) {
    errors
  }
}`;
    const data = await this.client.graphql(mutation, {
      projectPath,
      iid: String(args.merge_request_iid),
      userId: `gid://gitlab/User/${userId}`,
    });
    const payload = data?.mergeRequestReviewerRereview;
    if (!payload) {
      throw new Error(
        "Re-request review failed: merge request not found or you lack permission."
      );
    }
    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      throw new Error(`Re-request review failed: ${payload.errors.join("; ")}`);
    }
    return this.textResult(
      `Review re-requested from user ${userId} on ${projectPath}!${args.merge_request_iid}.`
    );
  }
}
