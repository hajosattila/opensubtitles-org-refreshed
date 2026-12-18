<!-- AI workflow template: 1.1.2 -->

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

- Assess task complexity. Recommend a different model or reasoning level only when materially useful; do not interrupt routine work or acknowledgements for model changes.
- Pause and report concrete blockers after repeated failures instead of making speculative changes.
- Never claim unconfirmed model switches or invent token, quota, or context statistics.

## Session Lifecycle and Completion

- Continue clearly requested work without unnecessary confirmation. Ask only about genuine blockers or consequential ambiguity; do not invent new tasks.
- At task completion, briefly report status, changed files, validation, limitations, and model/reasoning advice if useful.
- CONTINUE, NEW SESSION, and CLOSE are advisory status labels, not commands or approval requests. Do not require the user to repeat them. Recommend a fresh session for unrelated objectives or unreliable context, not length alone.
- Preserve necessary handoff state. Session closure never authorizes release.

## Testing and Release Workflow

- On the existing non-production development branch selected or designated for the task, implement, validate, commit and push in-scope changes without separate approval. Use the established development branch when appropriate; switch to a clearly designated existing branch only when safe, otherwise ask. Preserve independent tracks and unrelated work.
- Before pushing changes for user testing through an existing version-based update mechanism, increment the version according to project conventions and verify the update target. Documentation-only changes must not bump application versions.
- After a development push, report the commit, version if applicable, checks, limitations and the simplest test method. Continue remaining requested work without waiting for release approval; manual user testing is optional unless project rules require it, and must not be claimed unless confirmed.
- Publishing application changes to main, production, or a stable release requires explicit approval for that destination and change (e.g. "mehet main-be"). Plain "mehet", routine acknowledgements and session labels are not release approval. Explicitly requested documentation-only pushes do not authorize an application release.
- If only main exists, follow the established workflow: prepare and validate changes locally, and obtain release approval before publishing application changes. Do not create branches automatically.
- After release approval, follow the existing project-specific versioning, changelog, and synchronization rules. Preserve unrelated experimental changes.
- Do not introduce beta versioning, new branches, CI/CD workflows or additional testing infrastructure without explicit approval. Use existing checks and report their limitations.
- Record pending releases and relevant commits and verification limits in PROJECT_STATE.md at necessary handoffs.

- The userscript is installed directly from the repository. There is no build step. Run `node --check opensubtitles.user.js` for script changes and exercise affected paths in a browser using live pages or representative saved HTML. Distinguish fixture checks from live checks and report what remains unverified.
- The raw script on `main` is the install and update source. Released script changes use the `@version` metadata. Documentation-only changes leave it untouched.

## Documentation Maintenance

- Update [PROJECT_STATE.md](PROJECT_STATE.md) for significant decisions, milestones, unresolved issues and handoffs. Update this file only for permanent rules.
- Keep both files concise and current. Remove obsolete or duplicated material and omit secrets, sensitive personal information and chronological logs.

## Cross-AI Compatibility

- Treat `AGENTS.md` and `PROJECT_STATE.md` as canonical, provider-independent files that support manual initialization.
- Create separate AI-specific memory or instruction files only with explicit approval. Use a minimal reference if one is needed.
- Preserve existing AI-specific files, report conflicting instructions and avoid provider-specific documentation dependencies.
