import transporter from './transporter.js';

/* =========================
   Welcome Email
========================= */
export const sendWelcomeEmail = async (toEmail, username) => {
  await transporter.sendMail({
    to: toEmail,
    subject: "🎉 Welcome to Clueso",
    htmlContent: `
      <div style="font-family: Inter, Arial, sans-serif; background:#0f0f14; padding:24px;">
        <div style="max-width:600px;margin:auto;background:#1a1a24;border-radius:14px;overflow:hidden;">
          
          <!-- Header -->
          <div style="text-align:center;padding:32px;background:#6366f1;">
            <img src="https://clueso.io/logo.png" alt="Clueso Logo" style="height:40px;margin-bottom:12px;" />
            <h1 style="color:#ffffff;margin:0;font-size:26px;">Welcome to Clueso</h1>
            <p style="color:#e0e7ff;margin-top:8px;">
              Create product walkthroughs effortlessly
            </p>
          </div>

          <!-- Body -->
          <div style="padding:32px;color:#e5e7eb;">
            <p style="font-size:16px;">
              Hi <strong>${username}</strong>,
            </p>

            <p style="font-size:15px;line-height:1.6;color:#c7c9d1;">
              🎬 Welcome to <strong>Clueso</strong>!  
              You’re all set to record screens, generate step-by-step instructions, and turn workflows into shareable product demos.
            </p>

            <p style="font-size:14px;color:#9ca3af;">
              Signed in as: <strong>${toEmail}</strong>
            </p>

            <!-- CTA -->
            <div style="text-align:center;margin:32px 0;">
              <a href="https://clueso.io/dashboard"
                 style="background:#6366f1;color:#ffffff;text-decoration:none;
                        padding:14px 28px;border-radius:10px;
                        font-size:16px;font-weight:600;display:inline-block;">
                🚀 Go to Dashboard
              </a>
            </div>

            <p style="font-size:13px;color:#9ca3af;text-align:center;">
              If you didn’t create a Clueso account, you can safely ignore this email.
            </p>
          </div>

          <!-- Footer -->
          <div style="background:#0f0f14;padding:18px;text-align:center;color:#6b7280;font-size:12px;">
            © ${new Date().getFullYear()} Clueso. All rights reserved.
          </div>

        </div>
      </div>
    `,
  });
};

/* =========================
   Password Reset OTP
========================= */
export const sendPasswordResetOTPEmail = async (toEmail, otp) => {
  await transporter.sendMail({
    to: toEmail,
    subject: "🔐 Reset your Clueso password",
    htmlContent: `
      <div style="font-family: Inter, Arial, sans-serif; background:#0f0f14; padding:24px;">
        <div style="max-width:560px;margin:auto;background:#1a1a24;border-radius:14px;padding:32px;">
          
          <h2 style="color:#ffffff;text-align:center;">Password Reset</h2>

          <p style="color:#c7c9d1;font-size:15px;line-height:1.6;">
            We received a request to reset your Clueso password.
            Use the OTP below to continue.
          </p>

          <div style="text-align:center;margin:32px 0;">
            <div style="display:inline-block;
                        background:#252532;
                        color:#a5b4fc;
                        padding:18px 36px;
                        font-size:28px;
                        font-weight:700;
                        border-radius:10px;
                        letter-spacing:6px;">
              ${otp}
            </div>
            <p style="font-size:13px;color:#9ca3af;margin-top:10px;">
              Valid for 10 minutes
            </p>
          </div>

          <p style="font-size:14px;color:#9ca3af;">
            If you didn’t request this, ignore this email. Your account is safe.
          </p>

          <p style="font-size:12px;color:#6b7280;text-align:center;margin-top:32px;">
            © ${new Date().getFullYear()} Clueso
          </p>
        </div>
      </div>
    `,
  });
};

/* =========================
   Verify Account OTP
========================= */
export const sendVerifyOTPEmail = async (toEmail, otp) => {
  await transporter.sendMail({
    to: toEmail,
    subject: "🔒 Verify your Clueso account",
    htmlContent: `
      <div style="font-family: Inter, Arial, sans-serif; background:#0f0f14; padding:24px;">
        <div style="max-width:560px;margin:auto;background:#1a1a24;border-radius:14px;padding:32px;">
          
          <h2 style="color:#ffffff;text-align:center;">
            Verify Your Email
          </h2>

          <p style="color:#c7c9d1;font-size:15px;line-height:1.6;">
            Use the OTP below to verify your email and activate your Clueso account.
          </p>

          <div style="text-align:center;margin:32px 0;">
            <div style="display:inline-block;
                        padding:16px 32px;
                        font-size:28px;
                        font-weight:700;
                        background:#252532;
                        color:#a5b4fc;
                        border-radius:10px;
                        letter-spacing:5px;">
              ${otp}
            </div>
          </div>

          <p style="font-size:14px;color:#9ca3af;">
            This OTP is valid for <strong>10 minutes</strong>.
          </p>

          <p style="font-size:12px;color:#6b7280;text-align:center;margin-top:32px;">
            © ${new Date().getFullYear()} Clueso
          </p>
        </div>
      </div>
    `,
  });
};
