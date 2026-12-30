import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { Order } from '../models/Order.js';
import { getTicketsWithQrCodes } from './ticketService.js';
import { buildTicketEmail } from './ticketEmail.js';

// The transporter is created once, on the first email, and then reused.
let transporterPromise = null;

function getTransporter() {
  if (!transporterPromise) {
    transporterPromise = createTransporter().catch((err) => {
      transporterPromise = null; // let the next email try again
      throw err;
    });
  }
  return transporterPromise;
}

async function createTransporter() {
  const { smtpHost, smtpPort, smtpUser, smtpPass } = config.email;

  if (smtpHost) {
    return nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465, // 465 = TLS from the start; 587 = upgrade with STARTTLS
      auth: { user: smtpUser, pass: smtpPass },
    });
  }

  // No SMTP settings: create a free Ethereal test account. Ethereal accepts the email
  // but never delivers it; you read it through the preview link logged below.
  const account = await nodemailer.createTestAccount();
  logger.info(
    `Email: using a new Ethereal test inbox (${account.user} / ${account.pass}).\n` +
      '       To keep the same inbox, put these in server/.env as SMTP_HOST=smtp.ethereal.email, SMTP_USER and SMTP_PASS.',
  );
  return nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: { user: account.user, pass: account.pass },
  });
}

// Sends the buyer their tickets, with a QR code image for each one.
export async function sendTicketEmail(orderId) {
  const order = await Order.findById(orderId).populate('event', 'title venue startsAt');
  const tickets = await getTicketsWithQrCodes(order._id);
  const orderUrl = `${config.appUrl}/orders/${order._id}?token=${order.accessToken}`;

  const message = buildTicketEmail({ order, event: order.event, tickets, orderUrl });
  const transporter = await getTransporter();
  const info = await transporter.sendMail({ from: config.email.from, to: order.buyerEmail, ...message });

  // Only Ethereal messages have a preview URL; for a real SMTP server this is false.
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    logger.info(`Email: tickets sent to ${order.buyerEmail}. Preview: ${previewUrl}`);
  }
}
