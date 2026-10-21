import transporter from '../connection/nodemailer.js';
import {config} from '../config/config.js';


export const sendPasswordResetEmail = async (
    email: string,
    resetToken: string,
): Promise<void> => {
  const resetUrl =
    `http://localhost:5173/reset-password?token=${resetToken}`;

  await transporter.sendMail({
    from: config.smtp.user,
    to: email,
    subject: 'Splitify - Reset Your Password',
    text: `Click the following link to reset your password:
${resetUrl}

This link expires in 15 minutes.

If you did not request a password reset, ignore this email.`,
  });
};
