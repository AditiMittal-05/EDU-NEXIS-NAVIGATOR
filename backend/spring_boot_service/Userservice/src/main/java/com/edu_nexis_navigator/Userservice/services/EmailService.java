package com.edu_nexis_navigator.Userservice.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
	
	private final JavaMailSender javaMailSender;
	
	@Value("${spring.mail.username}")
	private String fromEmail;

	public EmailService(JavaMailSender javaMailSender) {
		this.javaMailSender = javaMailSender;
	}
	
	public void sendPasswordResetEmail(String toEmail, String token, long expirationMinutes) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("Password Reset Request - EDU-NEXIS NAVIGATOR");
        message.setText(
            "Hello,\n\n" +
            "We received a request to reset your password.\n" +
            "Use the reset token below within " + expirationMinutes + " minutes:\n\n" +
            "Token: " + token + "\n\n" +
            "If you did not request this, you can safely ignore this email."
        );
        javaMailSender.send(message);
    }
	
	
	

}
