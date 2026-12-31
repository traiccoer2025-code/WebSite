ALTER TABLE projects ADD COLUMN IF NOT EXISTS kind text CHECK (kind IN ('software','hardware')),
 ADD COLUMN IF NOT EXISTS link text, ADD COLUMN IF NOT EXISTS components_used jsonb NOT NULL DEFAULT '[]';
ALTER TABLE requests ADD COLUMN IF NOT EXISTS created_at timestamptz, ADD COLUMN IF NOT EXISTS decided_at timestamptz,
 ADD COLUMN IF NOT EXISTS decided_by int REFERENCES members;
ALTER TABLE requests ALTER COLUMN created_at SET DEFAULT now();
