/**
 * One-off: copy the rows of a local `pg_dump --format=custom` file into the Neon
 * database that `payload migrate` just created.
 *
 * Why not `pg_restore --data-only` directly: the dump lists tables in name order
 * (children before parents), so restoring it needs foreign-key triggers off.
 * Both ways to do that (`--disable-triggers`, `session_replication_role`) need
 * real Postgres superuser rights, which Neon does not grant — it fails with
 * `permission denied: ... is a system trigger`.
 *
 * This script instead loads the dump table by table with `pg_restore --table`,
 * parents first, in the order derived from the target's own foreign keys, with
 * foreign-key triggers left on. All statements are piped through `psql
 * --single-transaction`, so either every row arrives or none does.
 *
 * Targets that do allow `session_replication_role = replica` (local Postgres, a
 * self-hosted database) take a single bulk COPY path instead.
 *
 * Afterwards it advances every `id` sequence to the restored max, so the next
 * insert from the admin panel never collides with an existing id.
 *
 * It refuses to run unless the target is empty except for the migration's
 * `payload_migrations` row, and it only reads the dump file. Add `--dry-run` to
 * see the plan without writing.
 *
 *   NEON_DATABASE_URL='postgresql://...neon.tech/neondb?sslmode=require' \
 *     npx tsx src/scripts/restore-neon.ts .backups/db-<stamp>.dump
 */
import 'dotenv/config'
import { spawn } from 'child_process'
import fs from 'fs'
import { Client } from 'pg'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const dumpPath = args.find((a) => !a.startsWith('--'))
const targetUrl = process.env.NEON_DATABASE_URL

/** Written by `payload migrate` itself; the local `dev` row must not overwrite it. */
const SKIP = new Set(['payload_migrations'])
const EXPECTED_EMPTY: Record<string, number> = { payload_migrations: 1 }

type DumpTable = { name: string; rows: string[] }

function readDumpPlain(): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn('pg_restore', ['--no-owner', '--no-privileges', '--data-only', '--file=-', dumpPath!], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`pg_restore failed:\n${err}`))))
  })
}

/** Each row is kept as the raw COPY text line (tab-separated, escapes intact). */
function parseCopyRows(sql: string): DumpTable[] {
  const tables: DumpTable[] = []
  let current: DumpTable | undefined
  for (const line of sql.split('\n')) {
    if (!current) {
      const m = /^COPY public\.(\w+) \(.*\) FROM stdin;$/.exec(line)
      if (m) {
        current = { name: m[1], rows: [] }
        tables.push(current)
      }
    } else if (line === '\\.') {
      current = undefined
    } else {
      current.rows.push(line)
    }
  }
  return tables
}

/** Order tables so every referenced table comes before the tables that reference it. */
function parentFirst(names: string[], fks: { child: string; parent: string }[], skip: Set<string>): string[] {
  const deps = new Map(names.map((n) => [n, new Set<string>()]))
  for (const { child, parent } of fks) {
    if (child !== parent && deps.has(child) && deps.has(parent) && !skip.has(parent)) deps.get(child)!.add(parent)
  }
  const order: string[] = []
  const remaining = new Set(names)
  while (remaining.size > 0) {
    const ready = [...remaining].filter((n) => [...deps.get(n)!].every((p) => !remaining.has(p))).sort()
    if (ready.length === 0) throw new Error(`Foreign-key cycle between tables: ${[...remaining].join(', ')}`)
    for (const n of ready) {
      remaining.delete(n)
      order.push(n)
    }
  }
  return order
}

/** Plain SQL (COPY ... FROM stdin with inline rows) for one table, as pg_restore emits it. */
function tableSql(dump: string, name: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn('pg_restore', ['--no-owner', '--no-privileges', '--data-only', '--table=' + name, '--file=-', dump], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`pg_restore --table=${name} failed:\n${err}`))))
  })
}

/** Run SQL through psql as one transaction; rejects with psql's message on any error. */
function psql(url: string, sql: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('psql', ['--no-psqlrc', '--quiet', '--set=ON_ERROR_STOP=1', '--single-transaction', '--dbname=' + url, '--file=-'], {
      stdio: ['pipe', 'ignore', 'pipe'],
    })
    let stderr = ''
    child.stderr.on('data', (d) => (stderr += d))
    // psql may exit on the first error (e.g. a forbidden SET) before reading all input.
    child.stdin.on('error', () => undefined)
    child.on('error', reject)
    child.on('close', (code) => {
      const lines = stderr.split('\n').filter((l) => l && !/SECURITY WARNING|sslmode=require/.test(l))
      if (code !== 0) {
        reject(new Error(`Restore failed and was rolled back:\n${lines.slice(0, 8).join('\n')}`))
        return
      }
      for (const l of lines) if (/WARNING|ERROR/.test(l)) console.log(`  ${l}`)
      resolve()
    })
    child.stdin.end(sql)
  })
}

async function main() {
  if (!dumpPath || !targetUrl) {
    console.error('Usage: NEON_DATABASE_URL=... npx tsx src/scripts/restore-neon.ts <dump> [--dry-run]')
    process.exit(1)
  }
  if (!fs.existsSync(dumpPath)) {
    console.error(`Dump not found: ${dumpPath}`)
    process.exit(1)
  }

  const client = new Client({ connectionString: targetUrl })
  await client.connect()
  client.on('notice', (n) => console.log(`  ${n.message}`))
  try {
    const { rows: existing } = await client.query<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'`,
    )
    const targetTables = new Set(existing.map((r) => r.table_name))
    if (targetTables.size === 0) throw new Error('Target has no tables. Run `payload migrate` against it first.')

    const nonEmpty: string[] = []
    for (const t of targetTables) {
      const { rows } = await client.query(`select count(*)::int as n from public."${t}"`)
      if (rows[0].n !== (EXPECTED_EMPTY[t] ?? 0)) nonEmpty.push(`${t} (${rows[0].n})`)
    }
    if (nonEmpty.length > 0) {
      throw new Error(`Refusing to restore: target is not a freshly migrated database.\n  rows in: ${nonEmpty.join(', ')}`)
    }

    const dump = parseCopyRows(await readDumpPlain())
    const ignored = dump.filter((t) => SKIP.has(t.name) || !targetTables.has(t.name)).map((t) => t.name)
    const wanted = dump.filter((t) => !SKIP.has(t.name) && targetTables.has(t.name))
    const total = wanted.reduce((s, t) => s + t.rows.length, 0)
    const { rows: fks } = await client.query<{ child: string; parent: string }>(
      `select c.conrelid::regclass::text as child, c.confrelid::regclass::text as parent
         from pg_constraint c
        where c.contype = 'f' and c.connamespace = 'public'::regnamespace`,
    )
    const order = parentFirst(wanted.map((t) => t.name), fks, SKIP)
    const byName = new Map(wanted.map((t) => [t.name, t]))

    console.log(`${dumpPath}: ${total} rows in ${wanted.length} tables`)
    if (dryRun) {
      for (const n of order) console.log(`  ${n.padEnd(32)} ${String(byName.get(n)!.rows.length).padStart(4)}`)
      if (ignored.length) console.log(`Skipped: ${ignored.join(', ')}`)
      return
    }

    // Load everything in one transaction. `replica` lets rows arrive in dump order
    // with FK checks off; on Neon that SET is rejected and we fall back to
    // parent-first, one pg_restore --table per non-empty table.
    const nonEmptyTables = wanted.filter((t) => t.rows.length > 0)
    let mode = 'replica role, dump order'
    try {
      const parts = await Promise.all(nonEmptyTables.map((t) => tableSql(dumpPath!, t.name)))
      await psql(targetUrl!, ['SET LOCAL session_replication_role = replica;', ...parts].join('\n'))
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      if (!/permission denied|must be superuser|not permitted/i.test(message)) throw err
      console.log('Bulk path unavailable (session_replication_role is not permitted here); loading tables parent-first')
      mode = 'parent-first order'
      const parts: string[] = []
      for (const n of order) {
        if (byName.get(n)!.rows.length > 0) parts.push(await tableSql(dumpPath!, n))
      }
      await psql(targetUrl!, parts.join('\n'))
    }

    // 3. Sequences: nextval() must continue after the largest restored id.
    await client.query(`DO $$
      DECLARE
        r record;
        max_id bigint;
      BEGIN
        FOR r IN
          SELECT c.relname AS tbl, s.relname AS seq
            FROM pg_class s
            JOIN pg_depend d ON d.objid = s.oid AND d.deptype IN ('a', 'i')
            JOIN pg_class c ON c.oid = d.refobjid
           WHERE s.relkind = 'S' AND c.relnamespace = 'public'::regnamespace
        LOOP
          EXECUTE format('SELECT max(id) FROM public.%I', r.tbl) INTO max_id;
          IF max_id IS NULL THEN
            PERFORM setval(format('public.%I', r.seq)::regclass, 1, false);
          ELSE
            PERFORM setval(format('public.%I', r.seq)::regclass, max_id, true);
          END IF;
        END LOOP;
      END $$`)

    // 4. Verify row counts against the dump.
    const mismatches: string[] = []
    for (const n of order) {
      const { rows } = await client.query(`select count(*)::int as n from public."${n}"`)
      if (rows[0].n !== byName.get(n)!.rows.length) mismatches.push(`${n}: ${rows[0].n} != ${byName.get(n)!.rows.length}`)
    }
    if (mismatches.length > 0) throw new Error(`Row count mismatch after restore:\n  ${mismatches.join('\n  ')}`)
    console.log(`Restored ${total} rows (${mode}). Row counts match the dump.`)
    if (ignored.length) console.log(`Skipped: ${ignored.join(', ')}`)
  } finally {
    await client.end().catch(() => undefined)
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
