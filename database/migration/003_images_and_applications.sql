ALTER TABLE members ADD COLUMN IF NOT EXISTS photo_url text;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS image_url text;
CREATE TABLE IF NOT EXISTS applications (id serial PRIMARY KEY, name text NOT NULL, email text NOT NULL, phone text NOT NULL, year int NOT NULL,
 course text NOT NULL, specialization text NOT NULL, residence text NOT NULL CHECK (residence IN ('hosteller','day_scholar')), message text,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')), created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_application ON applications (email) WHERE status='pending';
