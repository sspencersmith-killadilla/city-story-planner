# Contributing to CommonWire

Cities: please contribute upstream instead of forking. Most customization belongs in `src/city.config.ts` and `src/i18n/`.

1. Open an issue describing the problem or feature, ideally with your municipality's use case.
2. Fork, branch from `main`, and keep changes focused.
3. Run `bun run test` and `bun run lint`. Add tests for business rules (linter, archive chain, SMS limits).
4. Accessibility is a release blocker: keyboard-test new UI, use semantic HTML, keep 4.5:1 contrast, label every control.
5. Never commit real resident data or secrets.
6. Translations: add or update `src/i18n/<lang>.json`; a native speaker should review.

By contributing you agree your work is licensed under the MIT License.
