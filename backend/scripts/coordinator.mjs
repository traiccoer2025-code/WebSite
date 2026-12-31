import pool from '../src/db.js';
import { hash } from '../src/password.js';
const [name, email, password] = process.argv.slice(2);
if (!password || password.length < 8) throw new Error('Usage: npm run coordinator -- "Name" email password(8+)');
await pool.query(`INSERT INTO members (name,email,password_hash,role) VALUES ($1,lower($2),$3,'coordinator')
 ON CONFLICT (email) DO UPDATE SET password_hash=$3, role='coordinator', left_at=NULL`, [name, email, hash(password)]);
await pool.end();
