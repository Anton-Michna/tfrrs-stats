const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

// SSL is on by default (hosted Postgres such as Neon requires it), and off for
// a database on this machine, which usually doesn't support it. Set
// DATABASE_SSL=true or DATABASE_SSL=false to force either way.
export function dbSslOption(
  databaseUrl: string | undefined,
): false | { rejectUnauthorized: boolean } {
  const override = process.env.DATABASE_SSL?.trim().toLowerCase();
  if (override === 'false') return false;
  if (override === 'true') return { rejectUnauthorized: false };

  let host = '';
  try {
    host = databaseUrl ? new URL(databaseUrl).hostname : '';
  } catch {
    // Unparseable URL: keep the SSL default.
  }

  return LOCAL_HOSTS.has(host) ? false : { rejectUnauthorized: false };
}
