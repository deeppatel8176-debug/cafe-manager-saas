const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:Saas_DB_123@db.ljpyhufcvvxgkmszohpw.supabase.co:5432/postgres',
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
