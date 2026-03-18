---
description: Review code for security vulnerabilities
allowed-tools: Read, Grep, Bash(git:*)
model: sonnet
---

Perform a comprehensive security review of this Angular codebase.

**Scope — changed files (if any):**

!`git diff --name-only HEAD 2>/dev/null || echo "(no changes)"`

**All tracked source files:**

!`git ls-files src/ 2>/dev/null | head -60`

---

Check for the following vulnerabilities:

**Injection Risks:**
- Template injection in Angular components (`[innerHTML]`, `bypassSecurityTrust*`)
- Command injection in any Node/build scripts
- SQL/NoSQL injection (if any backend code present)

**XSS:**
- Use of `DomSanitizer.bypassSecurityTrustHtml/Url/ResourceUrl/Script/Style`
- Direct `innerHTML` binding without sanitization
- `document.write` or unsafe DOM manipulation

**Authentication & Authorization:**
- Hardcoded secrets, API keys, or tokens in source files
- Sensitive data in `localStorage`/`sessionStorage` without encryption
- Missing auth guards on routes

**Dependencies:**
- Notably outdated or known-vulnerable packages (check `package.json`)

**Data Handling:**
- Sensitive data logged to console
- Unvalidated user input passed to third-party libraries

For each issue found, report:
- **File and line number**
- **Severity**: Critical / High / Medium / Low
- **Description** of the vulnerability
- **Recommended fix**

Prioritize by severity. If no issues are found, say so explicitly.
