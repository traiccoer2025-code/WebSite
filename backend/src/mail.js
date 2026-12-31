import nodemailer from 'nodemailer';
const { SMTP_HOST, SMTP_PORT = 465, SMTP_USER, SMTP_PASS } = process.env;
export const mailReady = !!SMTP_HOST;
const transport = mailReady && nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS.replace(/\s/g, '') } : undefined });
export const sendPassword = (to, password) => transport.sendMail({
  from: process.env.MAIL_FROM || SMTP_USER, to, subject: 'Your TRAIC portal password',
  text: `Your new temporary password is: ${password}\n\nIt works for 30 minutes. After logging in, change it under Account.\nIf you did not ask for this, ignore this email; your old password still works.`
});
export const sendCredentials = (to, name, password) => transport.sendMail({
  from: process.env.MAIL_FROM || SMTP_USER, to, subject: 'Your TRAIC portal login',
  text: `Hello ${name},\n\nYour TRAIC member account is ready.\n\nLogin page: ${process.env.PORTAL_URL || 'http://localhost:3000'}/portal\nEmail: ${to}\nTemporary password: ${password}\n\nPlease change the password under Account after your first login.`
});
