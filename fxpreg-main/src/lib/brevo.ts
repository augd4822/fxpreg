interface BrevoConfig {
  apiKey: string
  fromEmail: string
  fromName: string
}

export async function sendOtpEmail(
  config: BrevoConfig,
  toEmail: string,
  toName: string,
  otp: string
): Promise<boolean> {
  const body = {
    sender: {
      email: config.fromEmail,
      name: config.fromName,
    },
    to: [{ email: toEmail, name: toName }],
    subject: `${otp} — Your FinxaPay Verification Code`,
    htmlContent: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
      </head>
      <body style="margin:0;padding:0;background:#f4f7f6;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7f6;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
                
                <!-- Header -->
                <tr>
                  <td style="background:linear-gradient(135deg,#0f2c5c 0%,#1e40af 100%);padding:36px 40px;text-align:center;">
                    <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:700;letter-spacing:-0.5px;">FinxaPay</h1>
                    <p style="margin:6px 0 0;color:rgba(255,255,255,0.8);font-size:13px;">Payments. Simplified.</p>
                  </td>
                </tr>

                <!-- Body -->
                <tr>
                  <td style="padding:40px 40px 32px;">
                    <p style="margin:0 0 8px;color:#374151;font-size:15px;">Hello <strong>${toName}</strong>,</p>
                    <p style="margin:0 0 28px;color:#6b7280;font-size:14px;line-height:1.6;">
                      Use the verification code below to complete your FinxaPay registration.
                      This code expires in <strong>10 minutes</strong>.
                    </p>

                    <!-- OTP Box -->
                    <div style="background:#eff6ff;border:2px dashed #93c5fd;border-radius:10px;padding:28px;text-align:center;margin-bottom:28px;">
                      <p style="margin:0 0 8px;color:#1e3a8a;font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;">Verification Code</p>
                      <p style="margin:0;color:#0f2c5c;font-size:40px;font-weight:800;letter-spacing:12px;">${otp}</p>
                    </div>

                    <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
                      If you did not create a FinxaPay account, please ignore this email.
                      Do not share this code with anyone.
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background:#f9fafb;padding:20px 40px;border-top:1px solid #e5e7eb;text-align:center;">
                    <p style="margin:0;color:#9ca3af;font-size:12px;">
                      © ${new Date().getFullYear()} FinxaPay &nbsp;·&nbsp; Secure Banking &amp; Payment Services
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': config.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  })

  return response.ok
}
