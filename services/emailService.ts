import transporter from '../connection/nodemailer.js';
import {config} from '../config/config.js';


export const sendPasswordResetEmail = async (
    email: string,
    resetToken: string,
): Promise<void> => {
  const resetUrl =
    `${config.frontendUrl}/reset-password?token=${resetToken}`;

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


export const sendFriendInvitationEmail = async (
    email: string,
    senderName: string,
) => {
  await transporter.sendMail({
    from: config.smtp.user,
    to: email,
    subject: 'You are invited to join Splitify',
    text: `${senderName} has invited you to join Splitify.

Join Splitify to manage shared expenses with your friends.

Register here: ${config.frontendUrl}/register`,
  });
};
