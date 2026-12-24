/*************************************************
 * CineCircle
 * mailer.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Resend } from "resend";
import config from "../config/config";

function getClient(): Resend {
  if (!config.mail.resendApiKey) {
    throw new Error(
      "RESEND_API_KEY is not set in .env — sign up at https://resend.com and add your key."
    );
  }
  return new Resend(config.mail.resendApiKey);
}

export async function sendPasswordResetEmail(
  toEmail: string,
  displayName: string,
  resetLink: string
): Promise<void> {
  const resend = getClient();

  // In development, Resend only allows sending to the account owner's email.
  // Set RESEND_DEV_TO in .env to redirect all outbound mail to that address.
  const isDev = config.env !== "production";
  const recipient = isDev && config.mail.devTo ? config.mail.devTo : toEmail;

  const devNotice =
    isDev && recipient !== toEmail
      ? `<p style="background:#2a343a;color:#f0c56a;padding:10px 14px;border-radius:6px;font-size:12px;margin:0 0 20px;">
           <strong>DEV REDIRECT</strong> — Originally addressed to <code>${toEmail}</code>
         </p>`
      : "";

  const { error } = await resend.emails.send({
    from: config.mail.from || "CineCircle <onboarding@resend.dev>",
    to: recipient,
    subject: isDev && recipient !== toEmail
      ? `[DEV → ${toEmail}] Reset your CineCircle password`
      : "Reset your CineCircle password",
    text: [
      `Hi ${displayName},`,
      "",
      "We received a request to reset the password for your CineCircle account.",
      "",
      "Tap the link below to choose a new password (valid for 1 hour):",
      "",
      resetLink,
      "",
      "If you did not request this, you can safely ignore this email.",
      "",
      "— The CineCircle team",
    ].join("\n"),
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;background:#12171b;color:#f3f5f3;padding:32px;border-radius:12px;">
        ${devNotice}
        <div style="margin-bottom:24px;">
          <span style="font-size:22px;font-weight:800;color:#f3f5f3;">
            cine<span style="color:#00d950;">circle</span>
          </span>
        </div>
        <h2 style="font-size:20px;font-weight:700;margin:0 0 8px;color:#f3f5f3;">Reset your password</h2>
        <p style="color:#a7b0b3;margin:0 0 24px;line-height:1.6;">
          Hi <strong style="color:#f3f5f3;">${displayName}</strong>, we received a request to reset
          the password for your CineCircle account. This link expires in
          <strong style="color:#f3f5f3;">1 hour</strong>.
        </p>
        <a href="${resetLink}"
           style="display:inline-block;background:#00d950;color:#12171b;font-weight:700;
                  font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
          Reset password
        </a>
        <p style="color:#778287;font-size:13px;margin-top:24px;line-height:1.6;">
          If you didn't request this, you can safely ignore this email — your password won't change.
        </p>
        <hr style="border:none;border-top:1px solid #2b353a;margin:24px 0;" />
        <p style="color:#778287;font-size:12px;margin:0;">
          © ${new Date().getFullYear()} CineCircle. All rights reserved.
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }
}
