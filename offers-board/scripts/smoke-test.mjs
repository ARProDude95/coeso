#!/usr/bin/env node
/**
 * Deploy smoke test.
 *
 *   node scripts/smoke-test.mjs https://coeso-offers-board-gzjzfv.freebuff.site
 *
 * Every check is read-only and needs no credentials. It answers the question a
 * deploy receipt cannot: does the site actually serve its pages on this origin?
 * A publish can succeed while the Worker fails on a missing binding, so this
 * hits a real page, a real static asset and the database-backed health probe.
 *
 * Exit code 0 means every check passed; 1 means at least one failed.
 */

const base = (process.argv[2] ?? "").replace(/\/+$/, "");
if (!base) {
  console.error("Usage: node scripts/smoke-test.mjs <base-url>");
  process.exit(2);
}

const checks = [
  {
    name: "login page",
    path: "/login",
    expect: [200],
    contains: "Sign in",
  },
  {
    name: "board redirects a signed-out visitor",
    path: "/offers",
    expect: [307, 308, 302, 303],
    redirectIncludes: "/login",
  },
  {
    name: "admin redirects a signed-out visitor",
    path: "/admin",
    expect: [307, 308, 302, 303],
    redirectIncludes: "/login",
  },
  {
    name: "health probe",
    path: "/api/health",
    expect: [200],
    json: (body) => body.ok === true && body.database === "ok",
  },
  {
    name: "brand mark",
    path: "/coeso-logo.png",
    expect: [200],
    contentType: "image/",
  },
  {
    name: "sign-in API rejects an empty body",
    path: "/api/auth/login",
    method: "POST",
    body: {},
    expect: [401, 429, 503],
  },
];

const failures = [];

for (const check of checks) {
  const url = `${base}${check.path}`;
  const started = Date.now();

  try {
    const response = await fetch(url, {
      method: check.method ?? "GET",
      redirect: "manual",
      headers: check.body ? { "content-type": "application/json" } : undefined,
      body: check.body ? JSON.stringify(check.body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });

    const ms = Date.now() - started;
    const problems = [];

    if (!check.expect.includes(response.status)) {
      problems.push(`status ${response.status}, expected ${check.expect.join("/")}`);
    }

    if (check.redirectIncludes) {
      const location = response.headers.get("location") ?? "";
      if (!location.includes(check.redirectIncludes)) {
        problems.push(`redirect "${location}" does not include ${check.redirectIncludes}`);
      }
    }

    if (check.contentType) {
      const type = response.headers.get("content-type") ?? "";
      if (!type.includes(check.contentType)) {
        problems.push(`content-type "${type}"`);
      }
    }

    if (check.contains) {
      const text = await response.text();
      if (!text.includes(check.contains)) {
        problems.push(`body does not contain "${check.contains}"`);
      }
    }

    if (check.json) {
      const body = await response.json().catch(() => null);
      if (!check.json(body)) problems.push(`unexpected JSON ${JSON.stringify(body)}`);
    }

    if (problems.length > 0) {
      failures.push(`${check.name}: ${problems.join("; ")}`);
      console.log(`FAIL  ${check.name} (${response.status}, ${ms}ms) — ${problems.join("; ")}`);
    } else {
      console.log(`ok    ${check.name} (${response.status}, ${ms}ms)`);
    }
  } catch (error) {
    failures.push(`${check.name}: ${error.message}`);
    console.log(`FAIL  ${check.name} — ${error.message}`);
  }
}

console.log("");
if (failures.length > 0) {
  console.error(`${failures.length} of ${checks.length} checks failed on ${base}`);
  process.exit(1);
}
console.log(`All ${checks.length} checks passed on ${base}`);
