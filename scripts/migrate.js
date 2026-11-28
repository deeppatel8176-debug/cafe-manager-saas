const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

try {
  require('dotenv').config({ path: path.resolve(__dirname, '..', '.env.local') });
} catch (e) {}

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/postgres';

async function runMigrations() {
  console.log('Connecting to Supabase PostgreSQL at:', connectionString.replace(/:[^:]*@/, ':****@'));
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log('Connected successfully!');

    const files = [
      'supabase/migrations/20260101000000_init_schema.sql',
      'supabase/migrations/20260101000001_enable_anon_access.sql',
      'supabase/migrations/20260201000000_multitenant_saas_schema.sql',
    ];

    for (const relPath of files) {
      const fullPath = path.resolve(__dirname, '..', relPath);
      if (fs.existsSync(fullPath)) {
        console.log(`\nExecuting migration: ${relPath}...`);
        const sql = fs.readFileSync(fullPath, 'utf8');
        await client.query(sql);
        console.log(`✓ Completed: ${relPath}`);
      } else {
        console.warn(`File not found: ${fullPath}`);
      }
    }

    console.log('\nAll migrations applied successfully to new database!');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigrations();
