#!/usr/bin/env node
/**
 * Route test for the admin server features, without a browser.
 *
 *   node scripts/route-test.mjs [base-url] [--allow-remote]
 *
 * Covers the routes that the Control room buttons call:
 *   - application filters, sort and paging (the /admin server render)
 *   - backup restore in replace mode and in merge mode
 *   - the retention preview and the real retention delete
 *
 * It is destructive by design, so it saves the board first, runs every step
 * against synthetic test rows and then puts the saved board back with a
 * replace restore. Accounts are never touched (backups carry no password
 * hashes). It refuses to run against a non-loopback origin unless you pass
 * --allow-remote, because it changes data.
 *
 * Admin credentials come from ADMIN_USERNAME/ADMIN_PASSWORD, or from the
 * worker's .dev.vars file next to this project when the origin is local.
 *
 * Exit code 0 means every check passed; 1 means at least one failed; 2 means
 * the script could not start.
 */

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const allowRemote = args.includes("--allow-remote");
const base = (args.find((arg) => !arg.startsWith("--")) ?? "http://127.0.0.1:8799").replace(
  /\/+$/,
  "",
);

const isLoopback = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(base);
if (!isLoopback && !allowRemote) {
  console.error(
    `Refusing to run against ${base}: this test changes data. Pass --allow-remote if that is intended.`,
  );
  process.exit(2);
}

const DAY = 86_400_000;
const isoDaysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();

/** Admin credentials: environment first, then the local worker's .dev.vars. */
function credentials() {
  const user = process.env.ADMIN_USERNAME?.trim();
  const pass = process.env.ADMIN_PASSWORD;
  if (user && pass) return { username: user, password: pass };

  const devVars = path.join(import.meta.dirname, "..", ".dev.vars");
  if (!fs.existsSync(devVars)) return null;
  const values = {};
  for (const line of fs.readFileSync(devVars, "utf8").split(/\r?\n/)) {
    const index = line.indexOf("=");
    if (index > 0 && !line.trimStart().startsWith("#")) {
      values[line.slice(0, index).trim()] = line.slice(index + 1).trim();
    }
  }
  if (!values.ADMIN_USERNAME || !values.ADMIN_PASSWORD) return null;
  return { username: values.ADMIN_USERNAME, password: values.ADMIN_PASSWORD };
}

const login = credentials();
if (!login) {
  console.error(
    "No admin credentials. Set ADMIN_USERNAME and ADMIN_PASSWORD, or write them in offers-board/.dev.vars.",
  );
  process.exit(2);
}

const failures = [];

function report(name, problems) {
  if (problems.length === 0) {
    console.log(`ok    ${name}`);
    return;
  }
  failures.push(`${name}: ${problems.join("; ")}`);
  console.log(`FAIL  ${name} — ${problems.join("; ")}`);
}

/** One HTTP call against the worker. `cookie` is optional. */
async function request(route, options = {}) {
  const headers = { origin: base };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.cookie) headers.cookie = options.cookie;
  const response = await fetch(`${base}${route}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    redirect: "manual",
    signal: AbortSignal.timeout(30_000),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: response.status, headers: response.headers, text, json };
}

/**
 * The applications table puts `aria-label="Select <name>"` on every row
 * checkbox, so this reads the rows in the order the server rendered them.
 * The header checkbox is filtered out.
 */
function rowNames(html) {
  const names = [];
  for (const match of html.matchAll(/aria-label="Select ([^"]+)"/g)) {
    if (match[1] === "every application on this page") continue;
    names.push(match[1]);
  }
  return names;
}

function pagerLabel(html) {
  const match = html.match(/Showing \d+–\d+ of \d+ applications?/);
  return match ? match[0] : null;
}

/** Collect "<label> <actual>, expected <expected>" when the two differ. */
function expectEqual(problems, label, actual, expected) {
  if (actual !== expected) {
    problems.push(`${label} ${actual}, expected ${expected}`);
  }
}

function offer(id, title, daysAgo) {
  return {
    id,
    title,
    company: "Route Test Co",
    role_type: "closer",
    commission: "10% of contract value",
    pay_type: "Commission only",
    description: "Synthetic row written by scripts/route-test.mjs.",
    requirements: "",
    status: "open",
    featured: 0,
    closes_at: null,
    created_at: isoDaysAgo(daysAgo),
  };
}

function application({ id, offerId, name, status, daysAgo }) {
  return {
    id,
    offer_id: offerId,
    name,
    email: `${id}@example.com`,
    discord: id,
    experience: "Synthetic row written by scripts/route-test.mjs.",
    availability_hours: 20,
    message: "",
    status,
    account_id: null,
    account_username: "",
    created_at: isoDaysAgo(daysAgo),
  };
}

/**
 * 2 offers, 12 recent applications (2 hired) and one 400-day-old application
 * that the retention sweep should delete.
 */
function syntheticBackup() {
  const offers = [
    offer("route-test-offer-a", "Route test offer A", 30),
    offer("route-test-offer-b", "Route test offer B", 20),
  ];

  const applications = [];
  for (let index = 1; index <= 12; index += 1) {
    const number = String(index).padStart(2, "0");
    applications.push(
      application({
        id: `route-test-app-${number}`,
        offerId: index > 10 ? "route-test-offer-b" : "route-test-offer-a",
        name: `Route Test ${number}`,
        status:
          index === 12 || index === 11
            ? "hired"
            : index === 10
              ? "shortlisted"
              : index === 9
                ? "reviewing"
                : "new",
        daysAgo: index,
      }),
    );
  }

  applications.push(
    application({
      id: "route-test-app-old",
      offerId: "route-test-offer-a",
      name: "Route Test Old",
      status: "new",
      daysAgo: 400,
    }),
  );

  return {
    app: "coeso-offers-board",
    version: 2,
    generated_at: new Date().toISOString(),
    offers,
    applications,
    placements: [],
  };
}

/** A merge-only backup: one extra offer and one extra application. */
function extraBackup() {
  return {
    app: "coeso-offers-board",
    version: 2,
    generated_at: new Date().toISOString(),
    offers: [offer("route-test-offer-extra", "Route test offer extra", 5)],
    applications: [
      application({
        id: "route-test-app-extra",
        offerId: "route-test-offer-extra",
        name: "Route Test Extra",
        status: "new",
        daysAgo: 1,
      }),
    ],
    placements: [],
  };
}

async function backupOf(cookie) {
  const response = await request("/api/backup", { cookie });
  if (response.status !== 200 || !response.json) {
    throw new Error(`backup read failed (${response.status})`);
  }
  return response.json;
}

async function restore(cookie, backup, mode) {
  return request("/api/backup/restore", {
    method: "POST",
    cookie,
    body: { backup, mode },
  });
}

async function main() {
  console.log(`Route test against ${base}\n`);

  // --- session ---------------------------------------------------------------
  const signIn = await request("/api/auth/login", { method: "POST", body: login });
  const cookie = (signIn.headers.get("set-cookie") ?? "").split(";")[0];
  report("admin sign-in", signIn.status === 200 && cookie ? [] : [`status ${signIn.status}`]);
  if (!cookie) return;

  // --- anonymous requests are refused ---------------------------------------
  const guard = [
    ["admin page", await request("/admin")],
    ["backup download", await request("/api/backup")],
    ["retention preview", await request("/api/admin/retention")],
    [
      "retention delete",
      await request("/api/admin/retention", { method: "POST", body: { confirm: true } }),
    ],
    [
      "restore",
      await request("/api/backup/restore", {
        method: "POST",
        body: { backup: syntheticBackup(), mode: "merge" },
      }),
    ],
  ];
  {
    const problems = [];
    for (const [name, response] of guard) {
      const expected = name === "admin page" ? [307, 308] : [401];
      if (!expected.includes(response.status)) {
        problems.push(`${name} answered ${response.status}`);
      }
    }
    report("anonymous requests are refused", problems);
  }

  const original = await backupOf(cookie);
  let restored = false;

  try {
    // --- replace restore lays out the known board ----------------------------
    {
      const response = await restore(cookie, syntheticBackup(), "replace");
      const board = await backupOf(cookie);
      const problems = [];
      if (response.status !== 200 || response.json?.ok !== true) {
        problems.push(`status ${response.status} ${response.text.slice(0, 120)}`);
      }
      if (board.offers.length !== 2) problems.push(`${board.offers.length} offers, expected 2`);
      if (board.applications.length !== 13) {
        problems.push(`${board.applications.length} applications, expected 13`);
      }
      report("replace restore writes the backup and clears the board", problems);
    }

    // --- filters, sort and paging -------------------------------------------
    {
      const all = await request("/admin", { cookie });
      const names = rowNames(all.text);
      const problems = [];
      if (names.length !== 10) problems.push(`${names.length} rows on page one, expected 10`);
      if (pagerLabel(all.text) !== "Showing 1–10 of 13 applications") {
        problems.push(`pager says "${pagerLabel(all.text)}"`);
      }
      report("applications show ten per page", problems);
    }

    {
      const page = await request("/admin?page=2", { cookie });
      const names = rowNames(page.text);
      const problems = [];
      if (names.length !== 3) problems.push(`${names.length} rows, expected 3`);
      if (!names.includes("Route Test Old")) problems.push("the last page misses the oldest row");
      if (pagerLabel(page.text) !== "Showing 11–13 of 13 applications") {
        problems.push(`pager says "${pagerLabel(page.text)}"`);
      }
      report("paging reaches the rest of the rows", problems);
    }

    {
      const oldest = await request("/admin?sort=oldest", { cookie });
      const newest = await request("/admin", { cookie });
      const problems = [];
      if (rowNames(oldest.text)[0] !== "Route Test Old") {
        problems.push(`oldest sort starts with "${rowNames(oldest.text)[0]}"`);
      }
      if (rowNames(newest.text)[0] !== "Route Test 01") {
        problems.push(`newest sort starts with "${rowNames(newest.text)[0]}"`);
      }
      report("sort toggles between newest and oldest", problems);
    }

    {
      const hired = await request("/admin?status=hired", { cookie });
      const names = rowNames(hired.text);
      const problems = [];
      if (names.length !== 2) problems.push(`${names.length} rows, expected 2`);
      for (const name of names) {
        if (name !== "Route Test 11" && name !== "Route Test 12") {
          problems.push(`unexpected row "${name}"`);
        }
      }
      report("status filter keeps only that status", problems);
    }

    {
      const search = await request("/admin?q=Route%20Test%2007", { cookie });
      const names = rowNames(search.text);
      const problems = [];
      if (names.length !== 1) problems.push(`${names.length} rows, expected 1`);
      if (names[0] !== "Route Test 07") problems.push(`first row is "${names[0]}"`);
      report("search filter matches one application", problems);
    }

    {
      const none = await request("/admin?q=no-such-applicant-zz", { cookie });
      const problems = [];
      if (rowNames(none.text).length !== 0) problems.push("rows came back");
      if (!none.text.includes("No applications match these filters")) {
        problems.push("the empty state is missing");
      }
      report("a filter that matches nothing shows the empty state", problems);
    }

    {
      const byOffer = await request("/admin?offer=route-test-offer-b", { cookie });
      const names = rowNames(byOffer.text);
      const problems = [];
      if (names.length !== 2) problems.push(`${names.length} rows, expected 2`);
      for (const name of names) {
        if (name !== "Route Test 11" && name !== "Route Test 12") {
          problems.push(`unexpected row "${name}"`);
        }
      }
      report("offer filter keeps only that offer", problems);
    }

    // --- merge restore keeps what is already there ---------------------------
    {
      const response = await restore(cookie, syntheticBackup(), "merge");
      const board = await backupOf(cookie);
      const problems = [];
      if (response.status !== 200 || response.json?.ok !== true) {
        problems.push(`status ${response.status}`);
      }
      if (board.offers.length !== 2) problems.push(`${board.offers.length} offers, expected 2`);
      if (board.applications.length !== 13) {
        problems.push(`${board.applications.length} applications, expected 13`);
      }
      report("merge restore of the same backup adds nothing", problems);
    }

    {
      const response = await restore(cookie, extraBackup(), "merge");
      const board = await backupOf(cookie);
      const problems = [];
      if (response.status !== 200 || response.json?.ok !== true) {
        problems.push(`status ${response.status}`);
      }
      if (board.offers.length !== 3) problems.push(`${board.offers.length} offers, expected 3`);
      if (board.applications.length !== 14) {
        problems.push(`${board.applications.length} applications, expected 14`);
      }
      if (!board.applications.some((row) => row.id === "route-test-app-extra")) {
        problems.push("the new application is missing");
      }
      report("merge restore adds only the missing rows", problems);
    }

    {
      const response = await restore(cookie, syntheticBackup(), "replace");
      const board = await backupOf(cookie);
      const problems = [];
      if (response.status !== 200) problems.push(`status ${response.status}`);
      if (board.offers.length !== 2 || board.applications.length !== 13) {
        problems.push(`${board.offers.length} offers, ${board.applications.length} applications`);
      }
      if (board.applications.some((row) => row.id === "route-test-app-extra")) {
        problems.push("replace left the merged row behind");
      }
      report("replace restore drops rows the backup does not have", problems);
    }

    {
      const junk = await restore(cookie, { nope: 1 }, "merge");
      report(
        "a file that is not a backup is refused",
        junk.status === 400 && junk.json?.ok === false ? [] : [`status ${junk.status}`],
      );
    }

    // --- retention -----------------------------------------------------------
    {
      const preview = await request("/api/admin/retention", { cookie });
      const problems = [];
      if (preview.status !== 200) problems.push(`status ${preview.status}`);
      if (preview.json?.count !== 1) problems.push(`preview counts ${preview.json?.count}`);
      report("retention preview counts the old application", problems);
    }

    {
      const unconfirmed = await request("/api/admin/retention", {
        method: "POST",
        cookie,
        body: { days: 365 },
      });
      report(
        "retention refuses to delete without confirm",
        unconfirmed.status === 400 && unconfirmed.json?.error === "confirmation_required"
          ? []
          : [`answered ${unconfirmed.status}`],
      );
    }

    {
      const sweep = await request("/api/admin/retention", {
        method: "POST",
        cookie,
        body: { days: 365, confirm: true },
      });
      const board = await backupOf(cookie);
      const problems = [];
      if (sweep.status !== 200 || sweep.json?.deleted !== 1) {
        problems.push(`deleted ${sweep.json?.deleted}`);
      }
      if (board.applications.length !== 12) {
        problems.push(`${board.applications.length} applications left, expected 12`);
      }
      if (board.applications.some((row) => row.id === "route-test-app-old")) {
        problems.push("the old application is still there");
      }
      if (board.applications.some((row) => row.status === "hired") !== true) {
        problems.push("the hires were deleted too");
      }
      report("retention delete removes only the old, non-hired row", problems);
    }

    // --- housekeeping --------------------------------------------------------
    {
      const preview = await request("/api/admin/retention", { cookie });
      const house = preview.json?.housekeeping ?? {};
      const problems = [];
      if (preview.status !== 200) problems.push(`status ${preview.status}`);
      expectEqual(problems, "audit days", house.auditDays, 90);
      expectEqual(problems, "audit cap", house.auditMaxRows, 2000);
      expectEqual(problems, "attempt hours", house.attemptHours, 24);
      for (const key of ["attempts", "audit", "auditRows"]) {
        expectEqual(problems, `${key} type`, typeof house[key], "number");
      }
      report("housekeeping preview reports the limits and counts", problems);
    }

    {
      const before = (await request("/api/admin/retention", { cookie })).json
        ?.housekeeping;
      const run = await request("/api/admin/retention", {
        method: "POST",
        cookie,
        body: { target: "housekeeping" },
      });
      const after = (await request("/api/admin/retention", { cookie })).json
        ?.housekeeping;
      const problems = [];
      if (run.status !== 200 || run.json?.ok !== true) {
        problems.push(`status ${run.status} ${run.text.slice(0, 120)}`);
      }
      expectEqual(problems, "audit rows deleted", run.json?.deleted?.audit, before?.audit);
      expectEqual(
        problems,
        "sign-in rows deleted",
        run.json?.deleted?.attempts,
        before?.attempts,
      );
      expectEqual(problems, "audit rows left", after?.audit, 0);
      expectEqual(problems, "sign-in rows left", after?.attempts, 0);
      // The cleanup logs its own entry, so a fresh row must survive it.
      expectEqual(
        problems,
        "audit rows in the log",
        after?.auditRows,
        (before?.auditRows ?? 0) - (before?.audit ?? 0) + 1,
      );
      report("housekeeping prunes only what it previewed", problems);
    }
  } finally {
    // --- put the board back --------------------------------------------------
    if (original.offers.length > 0 || original.applications.length > 0) {
      const response = await restore(cookie, original, "replace");
      const board = await backupOf(cookie);
      const sameOffers =
        JSON.stringify(board.offers.map((row) => row.id).sort()) ===
        JSON.stringify(original.offers.map((row) => row.id).sort());
      const sameApplications =
        JSON.stringify(board.applications.map((row) => row.id).sort()) ===
        JSON.stringify(original.applications.map((row) => row.id).sort());
      const problems = [];
      if (response.status !== 200) problems.push(`status ${response.status}`);
      if (!sameOffers) problems.push("the offers do not match the saved board");
      if (!sameApplications) problems.push("the applications do not match the saved board");
      report("the saved board is back", problems);
      restored = sameOffers && sameApplications;
    } else {
      console.log(
        "note  the board was empty before the test, so the synthetic rows were left in place",
      );
    }
  }

  console.log("");
  if (failures.length > 0) {
    console.error(`${failures.length} checks failed on ${base}`);
    process.exitCode = 1;
    return;
  }
  console.log(`All checks passed on ${base}${restored ? " (board restored)" : ""}`);
}

await main();
