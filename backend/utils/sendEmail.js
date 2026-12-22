import nodemailer from 'nodemailer';

const sendEmail = async (options) => {
  // If email configuration is missing, log to console in dev mode
  if (!process.env.SMTP_USER || process.env.SMTP_USER === 'your_smtp_user') {
    console.log(`[Dev Email Simulation] To: ${options.email} | Subject: ${options.subject}`);
    console.log(`[Dev Email Body]:\n${options.message || options.html}`);
    return { simulated: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
    port: process.env.SMTP_PORT || 2525,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const mailOptions = {
    from: `${process.env.FROM_NAME || 'Thrifty Hub'} <${process.env.FROM_EMAIL || 'noreply@thriftyhub.com'}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html,
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
};

export default sendEmail;

