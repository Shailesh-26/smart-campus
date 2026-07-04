package com.example.demo.service;

import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private static final String MY_BOOKINGS_URL = "http://localhost:5173/my-bookings";
    private static final String VERIFY_URL = "http://localhost:5173/verify-email";

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    private String ctaButton(String text, String link, String color) {
        return """
            <a href="%s" style="display:inline-block;margin-top:20px;padding:12px 24px;
              background:%s;color:#ffffff;border-radius:10px;text-decoration:none;
              font-weight:600;font-size:14px;">%s</a>
            """.formatted(link, color, text);
    }

    private String detailRow(String label, String value) {
        return """
            <tr>
              <td style="padding:6px 0;color:#64748b;font-size:13px;width:90px;">%s</td>
              <td style="padding:6px 0;color:#0f172a;font-size:13px;font-weight:600;">%s</td>
            </tr>
            """.formatted(label, value);
    }

    private String detailCard(String roomNumber, String startTime, String endTime, String purpose) {
        String purposeRow = (purpose != null && !purpose.isBlank())
            ? detailRow("Purpose", purpose)
            : "";
        return """
            <table style="width:100%%;background:#f8fafc;border-radius:12px;padding:16px 18px;border-collapse:collapse;">
              %s
              %s
              %s
              %s
            </table>
            """.formatted(
                detailRow("Room", roomNumber),
                detailRow("From", startTime),
                detailRow("To", endTime),
                purposeRow
            );
    }

    private String wrapEmail(String accentColor, String emoji, String headline, String bodyHtml) {
        return """
            <div style="background:#f1f5f9;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
              <div style="max-width:560px;margin:0 auto;">

                <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;">
                  <tr>
                    <td style="background:#4f46e5;width:34px;height:34px;border-radius:9px;text-align:center;vertical-align:middle;">
                      <span style="color:#ffffff;font-weight:700;font-size:13px;">SC</span>
                    </td>
                    <td style="padding-left:10px;color:#0f172a;font-weight:700;font-size:15px;">
                      Smart Campus
                    </td>
                  </tr>
                </table>

                <div style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.08);">
                  <div style="background:%s;padding:26px 28px;">
                    <div style="font-size:30px;line-height:1;margin-bottom:8px;">%s</div>
                    <h1 style="margin:0;color:#ffffff;font-size:19px;font-weight:700;">%s</h1>
                  </div>
                  <div style="padding:28px;">
                    %s
                  </div>
                </div>

                <p style="text-align:center;color:#94a3b8;font-size:11px;margin-top:22px;line-height:1.6;">
                  This is an automated message from Smart Campus Room Booking System.<br/>
                  © 2026 Smart Campus · Please do not reply to this email.
                </p>
              </div>
            </div>
            """.formatted(accentColor, emoji, headline, bodyHtml);
    }

    // ✅ NEW — email verification
    public void sendVerificationEmail(String toEmail, String name, String token) {
        String link = VERIFY_URL + "?token=" + token;
        String body = """
            <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 16px;">
              Hi %s, welcome to Smart Campus! Please confirm your email address to activate your account.
            </p>
            <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 4px;">
              This link expires in 24 hours.
            </p>
            %s
            """.formatted(name, ctaButton("Verify Email Address", link, "#4f46e5"));

        sendHtmlEmail(toEmail, "📧 Verify your email — Smart Campus",
            wrapEmail("#4f46e5", "📧", "Confirm Your Email", body));
    }

    public void sendBookingConfirmation(String toEmail, String roomNumber,
                                         String startTime, String endTime, String purpose) {
        String body = """
            <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 16px;">
              We've received your room booking request. It's now pending admin approval —
              we'll email you as soon as a decision is made.
            </p>
            %s
            %s
            """.formatted(
                detailCard(roomNumber, startTime, endTime, purpose),
                ctaButton("View My Bookings", MY_BOOKINGS_URL, "#4f46e5")
            );

        sendHtmlEmail(toEmail, "📨 Booking Request Received — Smart Campus",
            wrapEmail("#4f46e5", "📨", "Booking Request Received", body));
    }

    public void sendBookingApproved(String toEmail, String roomNumber,
                                     String startTime, String endTime) {
        String body = """
            <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 16px;">
              Great news! Your room booking request has been approved by the admin.
            </p>
            %s
            <p style="color:#94a3b8;font-size:12px;margin-top:18px;">
              Please arrive on time. You can cancel anytime before it starts from My Bookings.
            </p>
            %s
            """.formatted(
                detailCard(roomNumber, startTime, endTime, null),
                ctaButton("View My Bookings", MY_BOOKINGS_URL, "#16a34a")
            );

        sendHtmlEmail(toEmail, "✅ Booking Approved — Smart Campus",
            wrapEmail("#16a34a", "✅", "Your Booking is Approved", body));
    }

    public void sendBookingRejected(String toEmail, String roomNumber,
                                     String startTime, String endTime) {
        String body = """
            <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 16px;">
              Unfortunately, your room booking request below was not approved.
            </p>
            %s
            <p style="color:#94a3b8;font-size:12px;margin-top:18px;">
              You're welcome to submit a new request for a different time slot or room.
            </p>
            %s
            """.formatted(
                detailCard(roomNumber, startTime, endTime, null),
                ctaButton("Book Another Room", "http://localhost:5173/rooms", "#dc2626")
            );

        sendHtmlEmail(toEmail, "❌ Booking Rejected — Smart Campus",
            wrapEmail("#dc2626", "❌", "Booking Not Approved", body));
    }

    public void sendBookingReminder(String toEmail, String roomNumber,
                                     String startTime, String endTime) {
        String body = """
            <p style="color:#475569;font-size:14px;line-height:1.6;margin:0 0 16px;">
              This is a friendly reminder that your booking is starting soon.
            </p>
            %s
            <p style="color:#94a3b8;font-size:12px;margin-top:18px;">
              Plans changed? You can still cancel from My Bookings before it starts.
            </p>
            %s
            """.formatted(
                detailCard(roomNumber, startTime, endTime, null),
                ctaButton("View My Bookings", MY_BOOKINGS_URL, "#d97706")
            );

        sendHtmlEmail(toEmail, "⏰ Starting in ~10 minutes — Smart Campus",
            wrapEmail("#d97706", "⏰", "Your Booking Starts Soon", body));
    }

    private void sendHtmlEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            mailSender.send(message);
        } catch (MessagingException e) {
            System.err.println("Failed to send email to " + to + ": " + e.getMessage());
        }
    }
}