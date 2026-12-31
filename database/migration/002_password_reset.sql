ALTER TABLE members ADD COLUMN IF NOT EXISTS reset_hash text, ADD COLUMN IF NOT EXISTS reset_expires timestamptz;
