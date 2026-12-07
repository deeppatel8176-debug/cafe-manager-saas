-- Clear dummy hardcoded defaults for newly registered cafe_settings rows
ALTER TABLE cafe_settings
  ALTER COLUMN gstin SET DEFAULT '',
  ALTER COLUMN fssai_lic_no SET DEFAULT '',
  ALTER COLUMN address SET DEFAULT '',
  ALTER COLUMN phone SET DEFAULT '',
  ALTER COLUMN tagline SET DEFAULT '';
