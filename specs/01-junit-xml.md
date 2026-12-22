Add support for JUnit XML test reports to Flake Court, so the court can try projects whose test runner writes JUnit XML (pytest, Go via gotestsum, Maven, Gradle) and not only Jest or Vitest JSON.

Requirements:
- In src/trials.mjs, add `parseJUnitReport(xml, targetDir)` that returns the same shape as `parseReport`: `{ results, failures }`, keyed by the same test id format (`<file> › <name>`). Use the `file` attribute of a testcase when present, else its `classname`. A testcase with a `<failure>` or `<error>` child is "failed", one with `<skipped>` is left out, any other is "passed". Keep failure excerpts to 600 characters.
- Choose the parser from the config: `"reportFormat": "jest-json"` (the default) or `"junit-xml"`.
- Write the XML parsing with no new dependency: a small, careful parser for the subset JUnit reports use is enough.
- Add tests in test/junit.test.mjs with a pytest-style report and a Go-style report, including a failure, an error and a skipped case.
- Update the README's "point the court at your own project" paragraph.
- Keep functions small and simple: the repository's SonarQube quality gate must keep passing.
- Run `npm test` and make sure every test passes. Do not commit.
