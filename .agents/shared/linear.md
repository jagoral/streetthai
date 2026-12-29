# Linear

Work lives in project **StreetThai** (`P-TOM-1`, UUID `7465c972-803f-4cbd-ace9-4b7416aa0a1c`), team `TOM`. Use the `linear` MCP server, whose tools may load late. T3 Code's own `list_issues` and `read_issue` read GitHub, not Linear.

| To | Call |
|---|---|
| Read an issue | `RetrieveEntities` with `entities: [{ type: "Issue", id: "TOM-123" }]` and `selectByType: { Issue: { identifier: true, title: true, description: true, status: true, parentIssue: true, subIssues: true, relations: true, comments: true, gitBranchName: true } }` |
| Look for a duplicate | `SearchEntities` with `entityType: "Issue"` and 1 to 5 short `queries` |
| List the project | `ListIssues` with `view: { type: "Project", projectId: <UUID> }`, at most 50 a page |
| Create | `CreateIssue` with `team: { key: "TOM" }`, `project: { id: <UUID> }`, `state: { name: "Todo" }`, `labels: [{ name: "Feature" }]`, `priority: 3`, and, when they apply, `parent: { id: <UUID> }` and `relationships: [{ isBlockedBy: <UUID> }]` |
| Change | `UpdateIssue` with `issue: { id: <UUID> }`. Edit a description with a `patch` operation, so text that somebody else added stays. Labels go in as `labels: [{ type: "add", labels: [{ name: "Bug" }] }]`, and relations as `issueRelations`, unlike in `CreateIssue` |
| Comment | `PostComment` with `target: { type: "Issue", id: <UUID> }` |

Every write takes a UUID, never `TOM-123`: read the issue first and use its `id`. An unknown field is refused with the list of valid ones, so read that list instead of guessing again.

- **Save before you change.** Write the old description to `.scratch/` first.
- **Link the issue** to the thread with `link_issue` when that tool exists.
- **States:** `Backlog` for an idea, `Todo` when it is ready, `In Progress` when code starts, `In Review` when the last PR of the issue is open, `Done` once that PR is merged and nothing in the issue is left. `Fixes TOM-123` in a PR body closes the issue at the merge, so only the last PR carries it. The others say `Part of TOM-123`. When a merge closed an issue too early, set it back to `In Progress`.
- **The repo is public and Linear is not.** Business facts, prices under discussion, people and private links stay in Linear. They never go into a commit, a PR or a file git tracks.
