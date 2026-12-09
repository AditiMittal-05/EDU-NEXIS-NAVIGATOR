package com.edu_nexis_navigator.Userservice.services;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.util.Date;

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

            InternetAddress sender = new InternetAddress(fromEmail, "EDU-NEXIS Navigator");
            helper.setFrom(sender);
            helper.setReplyTo(sender);
            helper.setTo(toEmail);
            helper.setSentDate(new Date());
            helper.setSubject("EDU-NEXIS Navigator: Password Reset Verification Code");

            String safeUser = (username != null && !username.isBlank()) ? username : "Learner";

            // 1. Clean Plain-Text Alternative (Prevents Gmail HTML-only spam flag)
            String plainTextBody =
                    "Hi " + safeUser + ",\n\n" +
                    "We received a request to reset the password for your EDU-NEXIS Navigator account.\n\n" +
                    "Your 6-digit verification code is: " + otpCode + "\n\n" +
                    "This code will expire in " + expirationMinutes + " minutes. Please do not share it with anyone.\n" +
                    "If you did not request a password reset, you can safely ignore this message.\n\n" +
                    "Regards,\n" +
                    "EDU-NEXIS Navigator Team\n" +
                    fromEmail;

            // 2. Clean Transactional HTML Body
            String htmlBody = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <title>EDU-NEXIS Navigator Verification Code</title>
                </head>
                <body style="margin:0; padding:0; background-color:#f8fafc; font-family: Arial, Helvetica, sans-serif; color:#1e293b;">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="padding:28px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:500px; background:#ffffff; border-radius:12px; border:1px solid #e2e8f0; overflow:hidden;">
                          <tr>
                            <td style="background-color:#4c1d95; padding:22px 28px;">
                              <div style="color:#ffffff; font-size:18px; font-weight:bold;">
                                EDU-NEXIS Navigator
                              </div>
                              <div style="color:#ddd6fe; font-size:12px; margin-top:4px;">
                                Account Security &amp; Verification
                              </div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:28px;">
                              <p style="margin:0 0 14px; font-size:15px; color:#0f172a;">
                                Hi <strong>%s</strong>,
                              </p>
                              <p style="margin:0 0 20px; font-size:14px; line-height:1.6; color:#334155;">
                                We received a password reset request for your EDU-NEXIS Navigator account. Enter the 6-digit verification code below to continue:
                              </p>
                              <div style="background-color:#f3e8ff; border:1px solid #d8b4fe; border-radius:10px; padding:16px; text-align:center; margin-bottom:20px;">
                                <span style="font-size:28px; font-weight:bold; letter-spacing:6px; color:#3b0764; font-family: 'Courier New', monospace;">
                                  %s
                                </span>
                              </div>
                              <p style="margin:0 0 12px; font-size:13px; line-height:1.5; color:#475569;">
                                This code is valid for <strong>%d minutes</strong>. For your security, please do not share this code with anyone.
                              </p>
                              <p style="margin:0; font-size:13px; line-height:1.5; color:#64748b;">
                                If you did not request this change, you can ignore this email and your password will remain unchanged.
                              </p>
                              <hr style="border:none; border-top:1px solid #e2e8f0; margin:22px 0 16px;" />
                              <p style="margin:0; font-size:12px; color:#64748b;">
                                Regards,<br />
                                <strong>EDU-NEXIS Navigator Team</strong><br />
                                %s
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(safeUser, otpCode, expirationMinutes, fromEmail);

            helper.setText(plainTextBody, htmlBody);
            javaMailSender.send(mimeMessage);
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new RuntimeException("Failed to send password reset OTP email: " + e.getMessage(), e);
        }
    }
}