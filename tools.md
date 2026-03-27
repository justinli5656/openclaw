# Tools

This file is the canonical registry for skills used with this workspace by both Codex and OpenClaw-side agents.

## Update Rule

- Whenever a skill is added, renamed, removed, or materially updated, update this file in the same change.
- Treat this as a shared rule for Codex, OpenClaw workflows, and the Mac Lobster setup.
- Keep entries short and operational so other agents can discover the right skill quickly.
- Separate global Codex skills from repo-local OpenClaw skills.

## Global Codex Skills

- `openai-docs`
  Official OpenAI docs lookup and model/API guidance.
- `playwright`
  Browser automation, page inspection, and UI validation.
- `doc`
  `.docx` generation and structured document editing.
- `pdf`
  PDF inspection, extraction, and output verification.
- `gh-fix-ci`
  GitHub CI failure inspection and repair workflow.
- `gh-address-comments`
  GitHub PR review-comment triage and follow-up.
- `security-best-practices`
  Security best-practice review and secure-by-default guidance.
- `security-threat-model`
  Threat modeling, attack-surface review, and mitigation planning.
- `screenshot`
  OS-level screenshot capture workflow.
- `frontend-skill`
  Frontend UI implementation with stronger visual direction.

## Repo-Local OpenClaw Skills

- `mintlify-docs`
  OpenClaw Mintlify docs workflow, link rules, and i18n boundaries.
- `lobster-sync-deploy`
  Lobster cross-host development sync, stable deployment, rollback, and pause-condition workflow.
- `openclaw-self-evolution`
  Turn repeated OpenClaw work into reusable local skills and references.
- `openclaw-pr-maintainer`
  Maintainer PR and issue triage, review, and landing workflow.
- `openclaw-release-maintainer`
  Release naming, release-note, and publish-readiness workflow.
- `openclaw-ghsa-maintainer`
  GitHub Security Advisory maintainer workflow.
- `openclaw-parallels-smoke`
  Parallels smoke, rerun, upgrade, and result-interpretation workflow.
- `openclaw-test-heap-leaks`
  Test memory-growth and heap-snapshot investigation workflow.
- `parallels-discord-roundtrip`
  Discord roundtrip validation inside the Parallels smoke flow.
- `security-triage`
  OpenClaw security-advisory triage and close-or-keep decisions.
