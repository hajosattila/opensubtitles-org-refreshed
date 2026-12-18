<!-- AI workflow template: 1.1.1 -->

# OpenSubtitles.org Refreshed

## Session Initialization

- Read [PROJECT_STATE.md](PROJECT_STATE.md) at the start of each session. Use the repository as the source of truth and verify assumptions from prior conversations.
- Check the active Git branch, upstream and working tree before changing files. Follow branch-specific rules and preserve unrelated user changes.
- Report discrepancies between documentation and implementation before resolving them.

## Project Structure and Conventions

- `opensubtitles.user.js` is the installable script and contains the JavaScript, userscript metadata and CSS. It enhances the legacy OpenSubtitles.org site through its existing DOM in Violentmonkey or Tampermonkey.
- `README.md` is the Hungarian installation guide, and `images/` holds the gallery originals and previews. Keep gallery links pointed at full-size images.
- Write developer documentation, code comments and developer-facing text in English. Communicate with the project owner in Hungarian. Preserve existing UI localization and Hungarian README content.
- Follow the script's vanilla JavaScript and scoped CSS patterns. Preserve existing download links, native search and form submission, and account-dependent actions when changing presentation.

## Execution Efficiency

- Inspect the smallest relevant set of files and avoid duplicate reads, calls and repository-wide analysis.
- Keep changes minimal and scoped, reuse existing patterns and avoid unsolicited refactors, dependencies and features.
- Run targeted validation and all required checks. Keep updates concise.

## Model and Reasoning Recommendations

- Assess complexity before implementation. Recommend a lighter model or lower reasoning for routine work, or escalation for complex work. Briefly explain the recommendation when useful.
- After repeated failures, pause and report the blocker instead of making speculative changes.
- Never claim unconfirmed model switches or invent token, quota or context statistics.

## Session Lifecycle and Completion

- Continue related work and flag stale or conflicting context. Recommend a fresh session for unrelated objectives or unreliable context.
- End implementation tasks with a concise status, changed files, validation, limitations and a next-step model or reasoning recommendation when useful.
- Include one session recommendation: CONTINUE for related work remaining, NEW SESSION for fresh context needed, or CLOSE for a completed objective.
- Preserve the necessary handoff state. Session closure never authorizes release.

## Testing and Release Workflow

- Before pushing a build for user testing through an existing version-based update mechanism, increment its version according to project conventions so installed copies detect the update. Documentation-only changes must not bump application versions; this does not authorize a stable release.
- The userscript is installed directly from the repository. There is no build step. Run `node --check opensubtitles.user.js` for script changes and exercise affected paths in a browser using live pages or representative saved HTML. Distinguish fixture checks from live checks and report what remains unverified.
- Where an established testing branch exists, implement, validate, commit and push development changes there first. If the active branch differs from the designated development branch, report it and obtain permission before switching. Without a testing branch, follow the established current-branch workflow.
- After a testing push, report the commit, validation, unverified behavior and the simplest existing way to try the change. Wait for release approval.
- The raw script on `main` is the install and update source. Publishing a completed change to `main`, deploying to production or creating a stable release requires explicit approval for that change. A development request alone is insufficient. An unambiguous “mehet” after the testing handoff counts as approval. Manual user testing is optional and must be confirmed before claiming it occurred.
- After approval, follow the existing release, versioning, changelog and branch synchronization practices. Released script changes use the `@version` metadata. Documentation-only changes leave it untouched. Preserve unrelated work on testing and independent branches.
- Do not introduce beta versioning, new branches, CI/CD workflows or additional testing infrastructure without explicit approval. Use the existing checks and report their limitations.

## Documentation Maintenance

- Update [PROJECT_STATE.md](PROJECT_STATE.md) for significant decisions, milestones, unresolved issues and handoffs. Update this file only for permanent rules.
- Keep both files concise and current. Remove obsolete or duplicated material and omit secrets, sensitive personal information and chronological logs.

## Cross-AI Compatibility

- Treat `AGENTS.md` and `PROJECT_STATE.md` as canonical, provider-independent files that support manual initialization.
- Create separate AI-specific memory or instruction files only with explicit approval. Use a minimal reference if one is needed.
- Preserve existing AI-specific files, report conflicting instructions and avoid provider-specific documentation dependencies.
