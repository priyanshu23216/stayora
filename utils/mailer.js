import "dotenv/config";

const RESEND_API_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "Stayora <noreply@bookstayora.in>";
const DEFAULT_SUPPORT_EMAIL = "support@bookstayora.in";

const FONT_STACK =
    "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO_STACK =
    "'SF Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace";

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function sanitizeHeaderText(value) {
    return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

function getSupportEmail() {
    return process.env.SUPPORT_EMAIL || DEFAULT_SUPPORT_EMAIL;
}

// ============================================================================
// Apple-Inspired Email UI Primitives
// ============================================================================

const BADGE_STYLES = {
    green: { bg: "#eafaf1", color: "#1d8348", dot: "#28cd41" },
    red: { bg: "#fff2f2", color: "#c9342b", dot: "#ff3b30" },
    blue: { bg: "#eef6ff", color: "#0071e3", dot: "#0071e3" },
    amber: { bg: "#fff6ec", color: "#b25000", dot: "#ff9500" },
};

function renderBadge(label, tone = "blue") {
    const palette = BADGE_STYLES[tone] || BADGE_STYLES.blue;
    return `
        <span style="display: inline-block; background-color: ${palette.bg}; color: ${palette.color}; font-family: ${FONT_STACK}; font-size: 12px; font-weight: 600; line-height: 1; letter-spacing: 0.01em; padding: 7px 12px; border-radius: 980px; white-space: nowrap;">
            <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background-color: ${palette.dot}; vertical-align: middle; margin-right: 6px;"></span><span style="vertical-align: middle;">${escapeHtml(label)}</span>
        </span>
    `;
}

function renderEyebrow(text, color = "#0071e3") {
    return `
        <p style="margin: 0 0 10px; font-family: ${FONT_STACK}; font-size: 11px; font-weight: 600; line-height: 16px; letter-spacing: 0.08em; text-transform: uppercase; color: ${color};">
            ${escapeHtml(text)}
        </p>
    `;
}

function renderButton(href, label, variant = "primary") {
    const bg = variant === "dark" ? "#1d1d1f" : "#0071e3";
    return `
        <table role="presentation" border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto;">
            <tr>
                <td align="center" style="border-radius: 980px; background-color: ${bg};">
                    <a href="${href}" target="_blank" rel="noopener noreferrer" style="display: inline-block; font-family: ${FONT_STACK}; font-size: 15px; font-weight: 500; line-height: 20px; letter-spacing: -0.01em; color: #ffffff; text-decoration: none; padding: 13px 28px; border-radius: 980px;">
                        ${escapeHtml(label)}
                    </a>
                </td>
            </tr>
        </table>
    `;
}

function renderDetailCard({ sectionTitle = "", rows = [], surface = "#f5f5f7" }) {
    const visibleRows = rows.filter(Boolean);
    const renderedRows = visibleRows
        .map((row, idx) => {
            const isLast = idx === visibleRows.length - 1;
            const isEmphasis = Boolean(row.emphasis);
            const borderTop = row.dividerTop ? "border-top: 1px solid #d2d2d7;" : "";
            const borderBottom = !isLast && !visibleRows[idx + 1]?.dividerTop
                ? "border-bottom: 1px solid #e5e5ea;"
                : "";
            const padding = isEmphasis ? "16px 20px" : "13px 20px";
            const labelColor = isEmphasis ? "#1d1d1f" : "#6e6e73";
            const labelWeight = isEmphasis ? "600" : "400";
            const labelSize = isEmphasis ? "15px" : "14px";
            const valueColor = row.valueColor || "#1d1d1f";
            const valueWeight = isEmphasis ? "700" : row.valueWeight || "500";
            const valueSize = isEmphasis ? "18px" : "14px";
            const valueFont = row.mono ? MONO_STACK : FONT_STACK;

            return `
                <tr>
                    <td style="padding: ${padding}; ${borderTop} ${borderBottom} font-family: ${FONT_STACK}; font-size: ${labelSize}; font-weight: ${labelWeight}; line-height: 20px; color: ${labelColor}; vertical-align: top;">
                        ${row.label}
                    </td>
                    <td align="right" style="padding: ${padding}; ${borderTop} ${borderBottom} font-family: ${valueFont}; font-size: ${valueSize}; font-weight: ${valueWeight}; line-height: 20px; color: ${valueColor}; font-variant-numeric: tabular-nums; vertical-align: top;">
                        ${row.value}
                    </td>
                </tr>
            `;
        })
        .join("");

    return `
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: ${surface}; border: 1px solid #e8e8ed; border-radius: 14px; border-collapse: separate; overflow: hidden;">
            ${sectionTitle ? `
            <tr>
                <td colspan="2" style="padding: 13px 20px 10px; border-bottom: 1px solid #e5e5ea; font-family: ${FONT_STACK}; font-size: 11px; font-weight: 600; line-height: 16px; letter-spacing: 0.08em; text-transform: uppercase; color: #86868b;">
                    ${escapeHtml(sectionTitle)}
                </td>
            </tr>
            ` : ""}
            ${renderedRows}
        </table>
    `;
}

function renderCallout({ title = "", bodyHtml, tone = "neutral" }) {
    const palettes = {
        neutral: { bg: "#f5f5f7", border: "#e5e5ea", title: "#1d1d1f", text: "#424245" },
        amber: { bg: "#fff8f0", border: "#fce2c4", title: "#9a4a00", text: "#6e3800" },
        red: { bg: "#fff5f5", border: "#ffd9d9", title: "#c9342b", text: "#424245" },
        blue: { bg: "#f2f8ff", border: "#d6e8ff", title: "#0071e3", text: "#424245" },
    };
    const palette = palettes[tone] || palettes.neutral;

    return `
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: ${palette.bg}; border: 1px solid ${palette.border}; border-radius: 14px; border-collapse: separate;">
            <tr>
                <td style="padding: 16px 20px; text-align: left;">
                    ${title ? `
                    <p style="margin: 0 0 6px; font-family: ${FONT_STACK}; font-size: 12px; font-weight: 600; line-height: 18px; letter-spacing: 0.04em; text-transform: uppercase; color: ${palette.title};">
                        ${escapeHtml(title)}
                    </p>
                    ` : ""}
                    <div style="margin: 0; font-family: ${FONT_STACK}; font-size: 14px; line-height: 22px; color: ${palette.text};">
                        ${bodyHtml}
                    </div>
                </td>
            </tr>
        </table>
    `;
}

function renderEmailLayout({
    title,
    preheader = "",
    maxWidth = 580,
    headerAlign = "left",
    badgeHtml = "",
    bodyHtml,
    footerNoteHtml = "",
}) {
    const safeTitle = escapeHtml(title);
    const safePreheader = escapeHtml(preheader);
    const supportEmail = getSupportEmail();
    const safeSupportEmail = escapeHtml(supportEmail);
    const year = new Date().getFullYear();

    const defaultFooterNote = `This is an automated message, please do not reply directly. Need assistance? Contact <a href="mailto:${safeSupportEmail}" style="color: #0071e3; text-decoration: none;">${safeSupportEmail}</a>.`;

    const headerInner =
        headerAlign === "center"
            ? `
                <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                    <tr>
                        <td align="center">
                            <span style="font-family: ${FONT_STACK}; font-size: 22px; font-weight: 700; line-height: 26px; letter-spacing: -0.03em; color: #1d1d1f;">Stayora<span style="color: #0071e3;">.</span></span>
                        </td>
                    </tr>
                </table>
            `
            : `
                <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                    <tr>
                        <td align="left" valign="middle">
                            <span style="font-family: ${FONT_STACK}; font-size: 22px; font-weight: 700; line-height: 26px; letter-spacing: -0.03em; color: #1d1d1f;">Stayora<span style="color: #0071e3;">.</span></span>
                        </td>
                        ${badgeHtml ? `<td align="right" valign="middle">${badgeHtml}</td>` : ""}
                    </tr>
                </table>
            `;

    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${safeTitle}</title>
    <style>
        html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            background-color: #f5f5f7 !important;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }
        a[x-apple-data-detectors] {
            color: inherit !important;
            text-decoration: none !important;
            font-size: inherit !important;
            font-family: inherit !important;
            font-weight: inherit !important;
            line-height: inherit !important;
        }
        @media only screen and (max-width: 600px) {
            .email-outer {
                padding: 20px 12px !important;
            }
            .email-card {
                border-radius: 16px !important;
            }
            .email-header {
                padding: 22px 24px 18px !important;
            }
            .email-body {
                padding: 28px 24px 30px !important;
            }
            .email-title {
                font-size: 23px !important;
                line-height: 29px !important;
            }
            .otp-code {
                font-size: 32px !important;
                letter-spacing: 8px !important;
                padding-left: 8px !important;
            }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f5f5f7; font-family: ${FONT_STACK}; color: #1d1d1f; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
    ${safePreheader ? `
    <div style="display: none; max-height: 0; max-width: 0; opacity: 0; overflow: hidden; mso-hide: all; font-size: 1px; line-height: 1px; color: #f5f5f7;">
        ${safePreheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>
    ` : ""}

    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f5f5f7;">
        <tr>
            <td align="center" class="email-outer" style="padding: 44px 16px 40px;">
                <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="email-card" style="max-width: ${maxWidth}px; background-color: #ffffff; border: 1px solid #e8e8ed; border-radius: 20px; border-collapse: separate; overflow: hidden; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);">
                    <!-- Header -->
                    <tr>
                        <td class="email-header" style="padding: 26px 36px 22px; border-bottom: 1px solid #f0f0f3;">
                            ${headerInner}
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td class="email-body" style="padding: 36px 36px 38px;">
                            ${bodyHtml}
                        </td>
                    </tr>
                </table>

                <!-- Quiet Apple-Style Footer -->
                <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: ${maxWidth}px;">
                    <tr>
                        <td align="center" style="padding: 24px 20px 0;">
                            <p style="margin: 0 0 8px; font-family: ${FONT_STACK}; font-size: 12px; line-height: 18px; color: #86868b;">
                                ${footerNoteHtml || defaultFooterNote}
                            </p>
                            <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 12px; line-height: 18px; color: #a1a1a6;">
                                &copy; ${year} Stayora Inc. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
}

// ============================================================================
// 1. Resend HTTPS API Sender
// ============================================================================

async function sendEmail({ to, subject, html, replyTo }) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        throw new Error("RESEND_API_KEY is not configured in environment variables");
    }

    const payload = {
        from: process.env.EMAIL_FROM || DEFAULT_FROM,
        to: Array.isArray(to) ? to : [to],
        subject: sanitizeHeaderText(subject),
        html,
    };

    if (replyTo) {
        payload.reply_to = replyTo;
    }

    const response = await fetch(RESEND_API_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            `Resend API error (${response.status}): ${data.message || response.statusText}`
        );
    }

    return data;
}

// ============================================================================
// 2. OTP Verification Email
// ============================================================================

export const sendOtpEmail = async (toEmail, otp, refCode = "") => {
    const safeOtp = escapeHtml(otp);
    const safeRef = escapeHtml(refCode);
    const subjectRef = refCode ? ` (Ref: ${sanitizeHeaderText(refCode)})` : "";

    const bodyHtml = `
        <div style="text-align: center;">
            ${renderEyebrow("Account Verification", "#0071e3")}
            <h1 class="email-title" style="margin: 0 0 12px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
                Verify your account
            </h1>
            <p style="margin: 0 auto 28px; max-width: 400px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
                Enter the 6-digit verification code below to complete your verification on Stayora.
            </p>

            <!-- OTP Surface -->
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 340px; margin: 0 auto 22px; background-color: #f5f5f7; border: 1px solid #e5e5ea; border-radius: 16px; border-collapse: separate;">
                <tr>
                    <td align="center" style="padding: 24px 16px;">
                        <span class="otp-code" style="display: inline-block; font-family: ${MONO_STACK}; font-size: 36px; font-weight: 700; line-height: 42px; letter-spacing: 10px; padding-left: 10px; color: #1d1d1f; font-variant-numeric: tabular-nums;">
                            ${safeOtp}
                        </span>
                        ${safeRef ? `
                        <p style="margin: 12px 0 0; font-family: ${FONT_STACK}; font-size: 12px; line-height: 16px; color: #86868b;">
                            Request Ref: <span style="font-family: ${MONO_STACK}; font-weight: 600; letter-spacing: 0.04em; color: #424245;">${safeRef}</span>
                        </p>
                        ` : ""}
                    </td>
                </tr>
            </table>

            <p style="margin: 0 0 8px; font-family: ${FONT_STACK}; font-size: 13px; line-height: 20px; color: #424245;">
                This code expires in <strong style="font-weight: 600; color: #1d1d1f;">10 minutes</strong>.
            </p>
            <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 20px; color: #86868b;">
                If you didn&rsquo;t request this code, you can safely ignore this email.
            </p>
        </div>
    `;

    return await sendEmail({
        to: toEmail,
        subject: `Stayora - Your Verification Code${subjectRef}`,
        html: renderEmailLayout({
            title: "Stayora Verification Code",
            preheader: `Your Stayora verification code is ${otp}. Valid for 10 minutes.`,
            maxWidth: 540,
            headerAlign: "center",
            bodyHtml,
        }),
    });
};

// ============================================================================
// 3. Booking Confirmation Email
// ============================================================================

export const sendBookingConfirmation = async (toEmail, booking) => {
    const safe = {
        bookingId: escapeHtml(booking.bookingId),
        hotelName: escapeHtml(booking.hotelName),
        roomType: escapeHtml(booking.roomType),
        roomsCount: escapeHtml(booking.roomsCount || 1),
        checkIn: escapeHtml(booking.checkIn),
        checkOut: escapeHtml(booking.checkOut),
        guests: escapeHtml(booking.guests),
        totalPrice: escapeHtml(booking.totalPrice),
        hostName: escapeHtml(booking.hostName),
        hostEmail: escapeHtml(booking.hostEmail),
    };
    const supportEmail = getSupportEmail();
    const safeSupportEmail = escapeHtml(supportEmail);

    const bodyHtml = `
        <h1 class="email-title" style="margin: 0 0 10px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
            Your stay is confirmed.
        </h1>
        <p style="margin: 0 0 26px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
            We&rsquo;re all set for your upcoming stay at <strong style="font-weight: 600; color: #1d1d1f;">${safe.hotelName}</strong>. Here is a summary of your reservation.
        </p>

        <!-- Check-In / Check-Out Strip -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 16px; background-color: #f5f5f7; border: 1px solid #e8e8ed; border-radius: 14px; border-collapse: separate;">
            <tr>
                <td width="50%" style="padding: 16px 20px; border-right: 1px solid #e5e5ea; vertical-align: top;">
                    <p style="margin: 0 0 4px; font-family: ${FONT_STACK}; font-size: 11px; font-weight: 600; line-height: 15px; letter-spacing: 0.08em; text-transform: uppercase; color: #86868b;">
                        Check-In
                    </p>
                    <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 15px; font-weight: 600; line-height: 21px; color: #1d1d1f; font-variant-numeric: tabular-nums;">
                        ${safe.checkIn}
                    </p>
                </td>
                <td width="50%" style="padding: 16px 20px; vertical-align: top;">
                    <p style="margin: 0 0 4px; font-family: ${FONT_STACK}; font-size: 11px; font-weight: 600; line-height: 15px; letter-spacing: 0.08em; text-transform: uppercase; color: #86868b;">
                        Check-Out
                    </p>
                    <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 15px; font-weight: 600; line-height: 21px; color: #1d1d1f; font-variant-numeric: tabular-nums;">
                        ${safe.checkOut}
                    </p>
                </td>
            </tr>
        </table>

        <!-- Reservation Details -->
        <div style="margin-bottom: 16px;">
            ${renderDetailCard({
                sectionTitle: "Reservation Details",
                rows: [
                    { label: "Booking Reference", value: `#${safe.bookingId}`, mono: true, valueWeight: "600" },
                    { label: "Property", value: safe.hotelName },
                    { label: "Room Category", value: safe.roomType },
                    { label: "Rooms", value: safe.roomsCount },
                    { label: "Guests", value: safe.guests },
                    {
                        label: "Total Paid",
                        value: `&#8377;${safe.totalPrice}`,
                        emphasis: true,
                        dividerTop: true,
                    },
                ],
            })}
        </div>

        <!-- Host Contact -->
        ${renderDetailCard({
            sectionTitle: "Host Contact",
            surface: "#ffffff",
            rows: [
                { label: "Host Name", value: safe.hostName },
                {
                    label: "Host Email",
                    value: `<a href="mailto:${safe.hostEmail}" style="color: #0071e3; text-decoration: none; font-weight: 500;">${safe.hostEmail}</a>`,
                },
            ],
        })}
    `;

    return await sendEmail({
        to: toEmail,
        replyTo: supportEmail,
        subject: `Booking Confirmed: ${sanitizeHeaderText(booking.hotelName)} (${sanitizeHeaderText(booking.bookingId)})`,
        html: renderEmailLayout({
            title: "Booking Confirmed",
            preheader: `Your reservation at ${booking.hotelName} (${booking.checkIn} to ${booking.checkOut}) is confirmed.`,
            maxWidth: 580,
            headerAlign: "left",
            badgeHtml: renderBadge("Confirmed", "green"),
            bodyHtml,
            footerNoteHtml: `Need to make changes or have questions? Simply reply to this email or contact our support team at <a href="mailto:${safeSupportEmail}" style="color: #0071e3; text-decoration: none;">${safeSupportEmail}</a>.`,
        }),
    });
};

// ============================================================================
// 4. Booking Cancellation Email
// ============================================================================

export const sendBookingCancellation = async (toEmail, booking) => {
    const safe = {
        bookingId: escapeHtml(booking.bookingId),
        hotelName: escapeHtml(booking.hotelName),
        roomType: booking.roomType ? escapeHtml(booking.roomType) : "",
        roomsCount: escapeHtml(booking.roomsCount || 1),
        checkIn: escapeHtml(booking.checkIn),
        checkOut: escapeHtml(booking.checkOut),
        totalPrice: escapeHtml(booking.totalPrice),
        refundNote: booking.refundNote ? escapeHtml(booking.refundNote) : "",
        refundAmount: typeof booking.refundAmount === "number" ? booking.refundAmount : null,
        refundPercent: typeof booking.refundPercent === "number" ? booking.refundPercent : 0,
    };
    const supportEmail = getSupportEmail();
    const safeSupportEmail = escapeHtml(supportEmail);

    const refundCopy = safe.refundNote
        ? `${safe.refundNote}${safe.refundAmount > 0 ? ' Eligible refunds are processed back to your original payment method within <strong style="font-weight: 600; color: #7c3a00;">5-7 business days</strong>.' : ""}`
        : 'If you are eligible for a refund, it will be processed back to your original payment method within <strong style="font-weight: 600; color: #7c3a00;">5-7 business days</strong>.';

    const bodyHtml = `
        <h1 class="email-title" style="margin: 0 0 10px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
            Your booking has been cancelled.
        </h1>
        <p style="margin: 0 0 24px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
            Your reservation at <strong style="font-weight: 600; color: #1d1d1f;">${safe.hotelName}</strong> has been cancelled as requested.
        </p>

        <!-- Refund Callout -->
        <div style="margin-bottom: 18px;">
            ${renderCallout({
                title: "Refund Information",
                tone: "amber",
                bodyHtml: refundCopy,
            })}
        </div>

        <!-- Cancellation Summary -->
        ${renderDetailCard({
            sectionTitle: "Cancellation Summary",
            rows: [
                { label: "Booking Reference", value: `#${safe.bookingId}`, mono: true, valueWeight: "600" },
                { label: "Property", value: safe.hotelName },
                safe.roomType ? { label: "Room Category", value: safe.roomType } : null,
                safe.roomType ? { label: "Rooms", value: safe.roomsCount } : null,
                { label: "Check-In", value: safe.checkIn },
                { label: "Check-Out", value: safe.checkOut },
                {
                    label: "Total Amount",
                    value: `&#8377;${safe.totalPrice}`,
                    emphasis: true,
                    dividerTop: true,
                },
                safe.refundAmount !== null
                    ? {
                          label: "Eligible Refund",
                          value: `&#8377;${escapeHtml(safe.refundAmount)}${safe.refundPercent > 0 ? ` (${escapeHtml(safe.refundPercent)}%)` : " (Non-refundable)"}`,
                          emphasis: true,
                          valueColor: safe.refundAmount > 0 ? "#1d8348" : "#6e6e73",
                      }
                    : null,
            ],
        })}
    `;

    return await sendEmail({
        to: toEmail,
        replyTo: supportEmail,
        subject: `Booking Cancelled: ${sanitizeHeaderText(booking.hotelName)} (${sanitizeHeaderText(booking.bookingId)})`,
        html: renderEmailLayout({
            title: "Booking Cancelled",
            preheader: `Your reservation #${booking.bookingId} at ${booking.hotelName} has been cancelled.`,
            maxWidth: 580,
            headerAlign: "left",
            badgeHtml: renderBadge("Cancelled", "red"),
            bodyHtml,
            footerNoteHtml: `If you didn&rsquo;t request this cancellation or have questions, simply reply to this email or contact us at <a href="mailto:${safeSupportEmail}" style="color: #0071e3; text-decoration: none;">${safeSupportEmail}</a>.`,
        }),
    });
};

// ============================================================================
// 5. Password Reset Email
// ============================================================================

export const resetPassEmail = async (toEmail, message) => {
    const trimmed = String(message ?? "").trim();
    const isResetLink = /^https?:\/\//i.test(trimmed);
    const safeMessage = escapeHtml(trimmed);

    const subject = isResetLink
        ? "Stayora - Reset Your Password"
        : "Stayora - Regarding Password Reset";

    const bodyHtml = isResetLink
        ? `
            <div style="text-align: center;">
                ${renderEyebrow("Password Reset", "#0071e3")}
                <h1 class="email-title" style="margin: 0 0 12px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
                    Reset your password
                </h1>
                <p style="margin: 0 auto 28px; max-width: 410px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
                    We received a request to reset the password for your Stayora account. Select the button below to choose a new password.
                </p>

                <div style="margin-bottom: 22px;">
                    ${renderButton(safeMessage, "Reset Password", "primary")}
                </div>

                <p style="margin: 0 0 26px; font-family: ${FONT_STACK}; font-size: 13px; line-height: 20px; color: #424245;">
                    This link expires in <strong style="font-weight: 600; color: #1d1d1f;">10 minutes</strong>.
                </p>

                <div style="margin-bottom: 22px;">
                    ${renderCallout({
                        tone: "neutral",
                        bodyHtml: `
                            <p style="margin: 0 0 6px; font-size: 12px; line-height: 18px; color: #6e6e73;">
                                If the button doesn&rsquo;t work, copy and paste this link into your browser:
                            </p>
                            <p style="margin: 0; font-family: ${MONO_STACK}; font-size: 12px; line-height: 19px; word-break: break-all;">
                                <a href="${safeMessage}" style="color: #0071e3; text-decoration: none;">${safeMessage}</a>
                            </p>
                        `,
                    })}
                </div>

                <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 20px; color: #86868b;">
                    If you didn&rsquo;t request this, you can safely ignore this email - your account remains secure.
                </p>
            </div>
        `
        : `
            <div style="text-align: center;">
                ${renderEyebrow("Account Notice", "#0071e3")}
                <h1 class="email-title" style="margin: 0 0 22px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
                    Sign-in notice
                </h1>

                <div style="margin-bottom: 22px;">
                    ${renderCallout({
                        tone: "blue",
                        bodyHtml: `<p style="margin: 0; font-size: 15px; line-height: 24px; color: #1d1d1f;">${safeMessage}</p>`,
                    })}
                </div>

                <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 20px; color: #86868b;">
                    If you didn&rsquo;t request this, you can safely ignore this email - your account remains secure.
                </p>
            </div>
        `;

    return await sendEmail({
        to: toEmail,
        subject,
        html: renderEmailLayout({
            title: isResetLink ? "Reset Your Password" : "Account Sign-In Notice",
            preheader: isResetLink
                ? "Use this link to reset your Stayora password. Valid for 10 minutes."
                : "Important sign-in information regarding your Stayora account.",
            maxWidth: 540,
            headerAlign: "center",
            bodyHtml,
        }),
    });
};

// ============================================================================
// 6. Password Changed Security Alert Email
// ============================================================================

export const passChangeAlertEmail = async (toEmail) => {
    const bodyHtml = `
        <div style="text-align: center;">
            ${renderEyebrow("Security Alert", "#c9342b")}
            <h1 class="email-title" style="margin: 0 0 12px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
                Your password was changed
            </h1>
            <p style="margin: 0 auto 26px; max-width: 410px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
                This is a confirmation that the password for your Stayora account was recently updated.
            </p>

            <div style="margin-bottom: 22px;">
                ${renderCallout({
                    title: "Didn't make this change?",
                    tone: "red",
                    bodyHtml:
                        "Sign in to Stayora using your usual method and reset your password immediately to keep your account protected.",
                })}
            </div>

            <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 20px; color: #86868b;">
                For your security, never share your password or verification codes with anyone.
            </p>
        </div>
    `;

    return await sendEmail({
        to: toEmail,
        subject: "Stayora - Security Alert: Your Password Was Changed",
        html: renderEmailLayout({
            title: "Your Stayora Password Was Changed",
            preheader: "Confirmation that your Stayora account password was recently updated.",
            maxWidth: 540,
            headerAlign: "center",
            bodyHtml,
        }),
    });
};

// ============================================================================
// 7. Property Approved Email (sent to host when admin approves a listing)
// ============================================================================

export const sendPropertyApprovedEmail = async (toEmail, property) => {
    const listingUrl = `${process.env.APP_URL}/listings/${encodeURIComponent(property.propertyId)}`;
    const safe = {
        title: escapeHtml(property.title),
        hostName: escapeHtml(property.hostName),
        city: escapeHtml(property.city),
        state: escapeHtml(property.state),
        listingUrl: escapeHtml(listingUrl),
    };
    const supportEmail = getSupportEmail();
    const safeSupportEmail = escapeHtml(supportEmail);

    const bodyHtml = `
        <h1 class="email-title" style="margin: 0 0 10px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
            Your listing is now live.
        </h1>
        <p style="margin: 0 0 26px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
            Hi <strong style="font-weight: 600; color: #1d1d1f;">${safe.hostName}</strong>, great news - your property <strong style="font-weight: 600; color: #1d1d1f;">${safe.title}</strong> has passed our verification review and is now live for guests to book on Stayora.
        </p>

        <div style="margin-bottom: 28px;">
            ${renderDetailCard({
                sectionTitle: "Listing Details",
                rows: [
                    { label: "Property", value: safe.title },
                    { label: "Location", value: `${safe.city}, ${safe.state}` },
                    {
                        label: "Status",
                        value: "Approved &amp; Live",
                        valueColor: "#1d8348",
                        valueWeight: "600",
                    },
                ],
            })}
        </div>

        <div style="text-align: center;">
            ${renderButton(safe.listingUrl, "View Live Listing", "primary")}
        </div>
    `;

    return await sendEmail({
        to: toEmail,
        replyTo: supportEmail,
        subject: `Listing Approved: ${sanitizeHeaderText(property.title)} is now live on Stayora`,
        html: renderEmailLayout({
            title: "Listing Approved",
            preheader: `${property.title} has passed verification and is now live on Stayora.`,
            maxWidth: 580,
            headerAlign: "left",
            badgeHtml: renderBadge("Approved", "green"),
            bodyHtml,
            footerNoteHtml: `Have questions about hosting? Simply reply to this email or contact our team at <a href="mailto:${safeSupportEmail}" style="color: #0071e3; text-decoration: none;">${safeSupportEmail}</a>.`,
        }),
    });
};

// ============================================================================
// 8. Property Rejected / Delisted Email (sent to host when admin rejects/delists)
// ============================================================================

export const sendPropertyRejectedEmail = async (toEmail, property) => {
    const editUrl = `${process.env.APP_URL}/host/listings/${encodeURIComponent(property.propertyId)}/edit`;
    const safe = {
        title: escapeHtml(property.title),
        hostName: escapeHtml(property.hostName),
        city: escapeHtml(property.city),
        state: escapeHtml(property.state),
        rejectionReason: escapeHtml(property.rejectionReason),
        editUrl: escapeHtml(editUrl),
    };
    const supportEmail = getSupportEmail();
    const safeSupportEmail = escapeHtml(supportEmail);

    const bodyHtml = `
        <h1 class="email-title" style="margin: 0 0 10px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
            Updates needed for your listing.
        </h1>
        <p style="margin: 0 0 24px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
            Hi <strong style="font-weight: 600; color: #1d1d1f;">${safe.hostName}</strong>, your property <strong style="font-weight: 600; color: #1d1d1f;">${safe.title}</strong> could not be approved (or has been unlisted) after review. Please see the feedback below.
        </p>

        <!-- Review Feedback -->
        <div style="margin-bottom: 18px;">
            ${renderCallout({
                title: "Review Feedback",
                tone: "red",
                bodyHtml: `<span style="color: #1d1d1f;">${safe.rejectionReason}</span>`,
            })}
        </div>

        <div style="margin-bottom: 28px;">
            ${renderDetailCard({
                sectionTitle: "Listing Details",
                rows: [
                    { label: "Property", value: safe.title },
                    { label: "Location", value: `${safe.city}, ${safe.state}` },
                    {
                        label: "Status",
                        value: "Not Approved",
                        valueColor: "#c9342b",
                        valueWeight: "600",
                    },
                ],
            })}
        </div>

        <div style="text-align: center;">
            ${renderButton(safe.editUrl, "Edit & Update Listing", "dark")}
        </div>
    `;

    return await sendEmail({
        to: toEmail,
        replyTo: supportEmail,
        subject: `Listing Update: ${sanitizeHeaderText(property.title)} was not approved`,
        html: renderEmailLayout({
            title: "Listing Review Update",
            preheader: `Action required: review feedback for your listing ${property.title}.`,
            maxWidth: 580,
            headerAlign: "left",
            badgeHtml: renderBadge("Not Approved", "red"),
            bodyHtml,
            footerNoteHtml: `Need help resolving this or have questions? Simply reply to this email or contact our team at <a href="mailto:${safeSupportEmail}" style="color: #0071e3; text-decoration: none;">${safeSupportEmail}</a>.`,
        }),
    });
};

// ============================================================================
// 9. Host Welcome Email (sent once when a guest upgrades to host)
// ============================================================================

export const sendHostWelcomeEmail = async (toEmail, hostName = "") => {
    const appUrl = (process.env.APP_URL || "https://bookstayora.in").replace(/\/+$/, "");
    const firstName = String(hostName ?? "").trim().split(/\s+/)[0] || "";
    const safe = {
        firstName: escapeHtml(firstName),
        newListingUrl: escapeHtml(`${appUrl}/host/listings/new`),
        dashboardUrl: escapeHtml(`${appUrl}/host/dashboard`),
    };
    const supportEmail = getSupportEmail();
    const safeSupportEmail = escapeHtml(supportEmail);

    const greeting = safe.firstName
        ? `Hi <strong style="font-weight: 600; color: #1d1d1f;">${safe.firstName}</strong>, your host account is now active.`
        : "Your host account is now active.";

    const bodyHtml = `
        <h1 class="email-title" style="margin: 0 0 10px; font-family: ${FONT_STACK}; font-size: 26px; font-weight: 600; line-height: 32px; letter-spacing: -0.025em; color: #1d1d1f;">
            Welcome to Stayora Hosting.
        </h1>
        <p style="margin: 0 0 26px; font-family: ${FONT_STACK}; font-size: 15px; line-height: 23px; color: #6e6e73;">
            ${greeting} You&rsquo;re all set to list properties and welcome guests on Stayora - while keeping full access to your personal trips.
        </p>

        <!-- Getting Started 3-Step Card -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 28px; background-color: #f5f5f7; border: 1px solid #e8e8ed; border-radius: 14px; border-collapse: separate; overflow: hidden;">
            <tr>
                <td colspan="2" style="padding: 13px 20px 10px; border-bottom: 1px solid #e5e5ea; font-family: ${FONT_STACK}; font-size: 11px; font-weight: 600; line-height: 16px; letter-spacing: 0.08em; text-transform: uppercase; color: #86868b;">
                    Getting Started
                </td>
            </tr>
            <tr>
                <td width="44" valign="top" style="padding: 15px 0 15px 20px; border-bottom: 1px solid #e5e5ea; font-family: ${MONO_STACK}; font-size: 12px; font-weight: 600; line-height: 20px; color: #0071e3;">
                    01
                </td>
                <td valign="top" style="padding: 14px 20px 14px 8px; border-bottom: 1px solid #e5e5ea;">
                    <p style="margin: 0 0 2px; font-family: ${FONT_STACK}; font-size: 14px; font-weight: 600; line-height: 20px; color: #1d1d1f;">
                        List your stay
                    </p>
                    <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 19px; color: #6e6e73;">
                        Add photos, room categories, nightly rates, and your cancellation policy.
                    </p>
                </td>
            </tr>
            <tr>
                <td width="44" valign="top" style="padding: 15px 0 15px 20px; border-bottom: 1px solid #e5e5ea; font-family: ${MONO_STACK}; font-size: 12px; font-weight: 600; line-height: 20px; color: #1d8348;">
                    02
                </td>
                <td valign="top" style="padding: 14px 20px 14px 8px; border-bottom: 1px solid #e5e5ea;">
                    <p style="margin: 0 0 2px; font-family: ${FONT_STACK}; font-size: 14px; font-weight: 600; line-height: 20px; color: #1d1d1f;">
                        Quick verification
                    </p>
                    <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 19px; color: #6e6e73;">
                        Our team reviews every listing so guests can book with complete confidence.
                    </p>
                </td>
            </tr>
            <tr>
                <td width="44" valign="top" style="padding: 15px 0 15px 20px; font-family: ${MONO_STACK}; font-size: 12px; font-weight: 600; line-height: 20px; color: #5856d6;">
                    03
                </td>
                <td valign="top" style="padding: 14px 20px 14px 8px;">
                    <p style="margin: 0 0 2px; font-family: ${FONT_STACK}; font-size: 14px; font-weight: 600; line-height: 20px; color: #1d1d1f;">
                        Go live &amp; host
                    </p>
                    <p style="margin: 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 19px; color: #6e6e73;">
                        Receive bookings and manage upcoming stays from your Host Dashboard.
                    </p>
                </td>
            </tr>
        </table>

        <!-- Primary Action -->
        <div style="text-align: center;">
            ${renderButton(safe.newListingUrl, "List Your First Stay", "primary")}
            <p style="margin: 14px 0 0; font-family: ${FONT_STACK}; font-size: 13px; line-height: 19px; color: #6e6e73;">
                Or go straight to your <a href="${safe.dashboardUrl}" target="_blank" rel="noopener noreferrer" style="color: #0071e3; text-decoration: none; font-weight: 500;">Host Dashboard</a>.
            </p>
        </div>
    `;

    return await sendEmail({
        to: toEmail,
        replyTo: supportEmail,
        subject: "Welcome to Stayora Hosting",
        html: renderEmailLayout({
            title: "Welcome to Stayora Hosting",
            preheader: "Your host account is active. List your first stay and start welcoming guests on Stayora.",
            maxWidth: 580,
            headerAlign: "left",
            badgeHtml: renderBadge("Host Active", "blue"),
            bodyHtml,
            footerNoteHtml: `Have questions about getting started? Simply reply to this email or contact our team at <a href="mailto:${safeSupportEmail}" style="color: #0071e3; text-decoration: none;">${safeSupportEmail}</a>.`,
        }),
    });
};
