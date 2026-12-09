package com.edu_nexis_navigator.Userservice.services;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;

@Service
public class EmailService {

    private final JavaMailSender javaMailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    public EmailService(JavaMailSender javaMailSender) {
        this.javaMailSender = javaMailSender;
    }

    public void sendPasswordResetEmail(String toEmail, String otpCode, long expirationMinutes) {
        sendPasswordResetEmail(toEmail, "Learner", otpCode, expirationMinutes);
    }

    public void sendPasswordResetEmail(String toEmail, String username, String otpCode, long expirationMinutes) {
        try {
            MimeMessage mimeMessage = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setFrom(new InternetAddress(fromEmail, "EDU-NEXIS Navigator"));
            helper.setTo(toEmail);
            helper.setSubject(otpCode + " is your EDU-NEXIS Navigator Password Reset OTP");

            String safeUser = (username != null && !username.isBlank()) ? username : "Learner";

            String htmlBody = """
                <!DOCTYPE html>
                <html>
                <body style="margin:0; padding:0; background-color:#f4f2f8; font-family: 'Segoe UI', Roboto, Arial, sans-serif;">
                  <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table width="100%%" cellpadding="0" cellspacing="0" style="max-width:520px; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 8px 24px rgba(59,7,100,0.10); border:1px solid #e9d5ff;">
                          <tr>
                            <td style="background:linear-gradient(135deg, #4c1d95 0%%, #6d28d9 100%%); padding:28px 32px; text-align:center;">
                              <div style="display:inline-block; background:rgba(255,255,255,0.16); color:#ffffff; font-weight:800; font-size:15px; padding:8px 14px; border-radius:10px; letter-spacing:1px;">
                                EN
                              </div>
                              <h1 style="margin:12px 0 4px; color:#ffffff; font-size:21px; font-weight:800; letter-spacing:0.3px;">
                                EDU-NEXIS Navigator
                              </h1>
                              <p style="margin:0; color:#ddd6fe; font-size:12px;">
                                AI Multi-Agent Career &amp; Opportunity Discovery Portal
                              </p>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:32px;">
                              <p style="margin:0 0 12px; color:#1e1b4b; font-size:16px; font-weight:700;">
                                Hello %s,
                              </p>
                              <p style="margin:0 0 22px; color:#475569; font-size:14px; line-height:1.6;">
                                We received a request to reset the password for your <strong>EDU-NEXIS Navigator</strong> account. Enter the 6-digit One-Time Password (OTP) below to verify your identity:
                              </p>
                              <div style="background:#f5f3ff; border:2px dashed #7c3aed; border-radius:12px; padding:18px; text-align:center; margin-bottom:22px;">
                                <div style="font-size:11px; font-weight:700; letter-spacing:1.4px; color:#6d28d9; text-transform:uppercase; margin-bottom:6px;">
                                  Your Verification OTP
                                </div>
                                <div style="font-size:32px; font-weight:800; letter-spacing:8px; color:#3b0764; font-family:monospace;">
                                  %s
                                </div>
                              </div>
                              <p style="margin:0 0 10px; color:#64748b; font-size:13px; line-height:1.5;">
                                This OTP is valid for <strong>%d minutes</strong>. For your security, never share this code with anyone.
                              </p>
                              <p style="margin:0; color:#94a3b8; font-size:12px;">
                                If you did not request a password reset, you can safely ignore this email.
                              </p>
                            </td>
                          </tr>
                          <tr>
                            <td style="background:#faf5ff; padding:16px 32px; border-top:1px solid #f3e8ff; text-align:center;">
                              <p style="margin:0; color:#6b21a8; font-size:12px; font-weight:600;">
                                EDU-NEXIS Navigator Security Team
                              </p>
                              <p style="margin:4px 0 0; color:#94a3b8; font-size:11px;">
                                Automated security notification • Do not reply to this email
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(safeUser, otpCode, expirationMinutes);

            helper.setText(htmlBody, true);
            javaMailSender.send(mimeMessage);
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new RuntimeException("Failed to send password reset OTP email: " + e.getMessage(), e);
        }
    }
}