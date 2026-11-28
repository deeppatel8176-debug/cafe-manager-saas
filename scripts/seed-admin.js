const { Client } = require('pg');

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/postgres';

const client = new Client({
  connectionString,
  ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: false },
});

async function seed() {
  await client.connect();
  console.log('Seeding initial SaaS tenant and default records...');

  // 1. Insert default tenant if not exists
  const tenantRes = await client.query(`
    INSERT INTO tenants (id, name, slug, plan, subscription_status, is_active, max_outlets, max_staff, contact_email, contact_phone)
    VALUES (
      'c0000000-0000-0000-0000-000000000001',
      'The Artisan Cafe (Main Outlet)',
      'artisan-cafe',
      'pro',
      'active',
      TRUE,
      3,
      15,
      'admin@artisancafe.in',
      '+91 98765 43210'
    )
    ON CONFLICT (id) DO NOTHING
    RETURNING id;
  `);

  // 2. Insert initial cafe settings tied to this tenant
  await client.query(`
    INSERT INTO cafe_settings (id, tenant_id, cafe_name, address, phone, email, currency, currency_code, tax_type, default_cgst_rate, default_sgst_rate)
    VALUES (
      'a0000000-0000-0000-0000-000000000001',
      'c0000000-0000-0000-0000-000000000001',
      'The Artisan Cafe',
      'Shop 14, High Street Avenue, Mumbai',
      '+91 98765 43210',
      'admin@artisancafe.in',
      '₹',
      'INR',
      'GST',
      2.5,
      2.5
    )
    ON CONFLICT (id) DO NOTHING;
  `);

  console.log('Default tenant and settings seeded successfully!');
  await client.end();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
