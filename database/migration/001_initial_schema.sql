CREATE TABLE IF NOT EXISTS members (id serial PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE, phone text, year int, course text,
 specialization text, residence text CHECK (residence IN ('hosteller','day_scholar')),
 role text NOT NULL DEFAULT 'member' CHECK (role IN ('coordinator','co_coordinator','convener','member')),
 password_hash text NOT NULL, joined_at date NOT NULL DEFAULT CURRENT_DATE, left_at date, contribution text);
CREATE UNIQUE INDEX IF NOT EXISTS one_convener ON members (role) WHERE role='convener' AND left_at IS NULL;
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, member_id int NOT NULL REFERENCES members, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS projects (id serial PRIMARY KEY, title text NOT NULL, description text, leader_id int NOT NULL REFERENCES members,
 status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','running','completed')));
CREATE TABLE IF NOT EXISTS teams (project_id int REFERENCES projects, member_id int REFERENCES members, accepted boolean NOT NULL DEFAULT false, PRIMARY KEY (project_id, member_id));
CREATE TABLE IF NOT EXISTS components (id serial PRIMARY KEY, name text NOT NULL UNIQUE, total int NOT NULL CHECK (total>=0), damaged int NOT NULL DEFAULT 0 CHECK (damaged BETWEEN 0 AND total));
CREATE TABLE IF NOT EXISTS requests (id serial PRIMARY KEY, project_id int NOT NULL REFERENCES projects, component_id int NOT NULL REFERENCES components,
 member_id int NOT NULL REFERENCES members, quantity int NOT NULL CHECK (quantity>0),
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','issued','rejected','returned')));
CREATE TABLE IF NOT EXISTS showcase (id serial PRIMARY KEY, kind text NOT NULL CHECK (kind IN ('work','patent')), title text NOT NULL, summary text);
CREATE TABLE IF NOT EXISTS activity (id serial PRIMARY KEY, actor_id int NOT NULL REFERENCES members, action text NOT NULL, details jsonb, at timestamptz NOT NULL DEFAULT now());
