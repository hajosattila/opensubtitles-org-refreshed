<!-- AI workflow template: 1.2.2 -->

# OpenSubtitles.org Refreshed

## Session Initialization
- Read AGENTS.md and the selected branch's PROJECT_STATE.md. The verified repository is the source of truth for implementation; explicit user instructions govern scope.
- Distinguish FRESH from RESUME before selecting a branch. Explicit redirection wins; otherwise RESUME uses the EXIT repository, branch and full checkpoint SHA, or an unambiguous durable branch-specific record. Defaults apply only to FRESH.
- Query the live remote ref, fetch the exact branch even if excluded by the fetch refspec, and verify HEAD, upstream, working tree (including relevant untracked files), and ahead/behind/divergence. Verify that the expected checkpoint is an ancestor of both remote tip and checked-out HEAD. A newer tip is acceptable if continuity is proven and synchronization is safe. Missing/conflicting context, unsafe divergence or threatened local work blocks continuation; never silently fall back, reset or clean.

## Scope and Efficiency
- Execute clearly authorized work without repeated approval. Ask only for material ambiguity or blockers. Inspect relevant files, minimize changes and run proportional required checks. Avoid unsolicited features, refactors, dependencies and infrastructure.
- Communicate in Hungarian; use English for developer documentation, code comments and developer-facing text. Preserve existing localization. Recommend model/reasoning changes only when materially useful; never invent usage statistics. CONTINUE, NEW SESSION and CLOSE are advisory, not approval requests.

## Documentation and Authority
- AGENTS.md contains durable user-approved rules; PROJECT_STATE.md contains current branch-specific facts, accepted decisions, unresolved issues and next authorized objectives. Neither is a chronological log. Keep both concise and provider-independent.
- Do not turn one-off tasks, historical actions, links, inferred preferences or external service mentions into permanent rules, recurring tasks or release dependencies. Preserve historical facts as facts. Remove obsolete or demonstrably unauthorized obligations; flag genuinely ambiguous rules without inventing replacements. New permanent project-specific rules require explicit user approval.
- Update state at meaningful milestones and handoffs; change permanent rules only when authorized. Preserve independent tracks. Do not duplicate README/changelog content or create AI-specific files without approval. Never store secrets or sensitive personal data.

## Development and Release
- On the designated existing non-production branch, implement, validate, commit and push authorized work without separate approval. Before distributing a test build through version-based updates, increment the test version per project conventions and verify its update target. Documentation-only changes do not bump application versions.
- Application publication to main/production/stable requires explicit approval for that destination and change; a generic acknowledgement or EXIT is not release approval. If only main exists, prepare and validate locally until release is approved. Do not create remote branches, new versioning schemes or CI/test infrastructure without approval.
- Follow approved project versioning and changelog conventions. Release completion requires successful GitHub publication and verification. External publication, synchronization or verification is a separate task only when explicitly requested; it is not a release dependency.
- Report checks and limitations; never claim manual acceptance or live testing without evidence. Use actual running-project screenshots for visual verification, not synthetic previews.

## Checkpoints and Handoff
- Save substantial authorized work at meaningful milestones, before test delivery and before session/model/workspace changes. Local commits, stashes, generated artifacts and chat summaries are not durable source backups. Unaccepted work remains WIP.
- Use only an existing authorized remote destination. Verify live ref, upstream, staged scope, full outgoing commit range and diff; preserve unrelated staged/unstaged/untracked work. No secrets, force push, history rewrite or unsafe branch switching. Check whether push, CI or version changes distribute code; do not bypass release approval. If unsafe, request an approved non-distribution checkpoint target.
- On EXIT, reconcile authorized work and update branch-specific state with version (if applicable), implementation commits, acceptance, checks/limits and next objective. Commit only authorized work and necessary documentation; no empty commits. Verify the final full SHA directly against the remote ref after push, or verify the existing checkpoint if unchanged. Do not embed a commit's own SHA in its contents.
- CLOSE requires all necessary authorized work and handoff documentation in the verified remote checkpoint. Otherwise report HANDOFF BLOCKED, exact missing work and safe recovery options; do not claim closure or rely on workspace retention.

## Project Structure and Conventions

- `opensubtitles.user.js` is the installable script and contains the JavaScript, userscript metadata and CSS. It enhances the legacy OpenSubtitles.org site through its existing DOM in Violentmonkey or Tampermonkey.
- `README.md` is the Hungarian installation guide, and `images/` holds the gallery originals and previews. Keep gallery links pointed at full-size images.
- Write developer documentation, code comments and developer-facing text in English. Communicate with the project owner in Hungarian. Preserve existing UI localization and Hungarian README content.
- Follow the script's vanilla JavaScript and scoped CSS patterns. Preserve existing download links, native search and form submission, and account-dependent actions when changing presentation.

- The userscript is installed directly from the repository. There is no build step. Run `node --check opensubtitles.user.js` for script changes and exercise affected paths in a browser using live pages or representative saved HTML. Distinguish fixture checks from live checks and report what remains unverified.
- The raw script on `main` is the install and update source. Released script changes use the `@version` metadata. Documentation-only changes leave it untouched.
