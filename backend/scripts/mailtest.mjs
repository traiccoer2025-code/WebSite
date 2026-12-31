import { mailReady, sendPassword } from '../src/mail.js';
if (!mailReady) console.error('SMTP_HOST is missing from backend/.env');
else await sendPassword(process.env.SMTP_USER, 'THIS-IS-ONLY-A-TEST')
  .then(() => console.log('Test email sent to', process.env.SMTP_USER))
  .catch(e => console.error('Mail failed:', e.message));
