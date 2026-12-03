const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const env = fs.readFileSync(envPath, 'utf8');
    const match = env.match(/^DATABASE_URL=(.+)$/m);
    if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
  }
  throw new Error('DATABASE_URL not found in environment or .env.local');
}

const client = new Client({
  connectionString: getDatabaseUrl(),
  ssl: { rejectUnauthorized: false },
});

async function main() {
  await client.connect();

  console.log('--- ALL PROFILES ---');
  const profiles = await client.query('SELECT id, full_name, email, phone, role, tenant_id FROM profiles');
  console.log(profiles.rows);

  console.log('\n--- ALL TENANTS ---');
  const tenants = await client.query('SELECT id, name, slug, owner_id, contact_email, contact_phone FROM tenants');
  console.log(tenants.rows);

  console.log('\n--- ALL CAFE SETTINGS ---');
  const settings = await client.query('SELECT id, tenant_id, cafe_name, phone, email, address FROM cafe_settings');
  console.log(settings.rows);

  await client.end();
}

main().catch(console.error);
