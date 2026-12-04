// Generates an A4 Booking Confirmation PDF in memory (zero temp disk writes)
// featuring Stayora's Ivory Letterhead design and an offline-scannable verification QR code.

import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const COLORS = {
    paper: "#fcfbf8",
    white: "#ffffff",
    ink: "#191714",
    inkSecondary: "#575148",
    inkMuted: "#787166",
    bronze: "#92723c",
    bronzeRule: "#b89a64",
    hairline: "#dbd7cf",
    hairlineLight: "#ebe7df",
    positive: "#15803d",
};

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function buildShortBookingRef(bookingId) {
    const clean = String(bookingId || "")
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 8)
        .toUpperCase();
    return clean ? `STY-${clean}` : "STY-BOOKING";
}

function parseIsoDateParts(dateStr) {
    const raw = String(dateStr || "").trim();
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) {
        return {
            dayMonth: raw || "-",
            weekdayYear: "",
            full: raw || "-",
        };
    }
    const year = Number(match[1]);
    const monthIdx = Number(match[2]) - 1;
    const day = Number(match[3]);
    const dt = new Date(Date.UTC(year, monthIdx, day));
    const month = MONTHS_SHORT[dt.getUTCMonth()] || "";
    const weekday = WEEKDAYS_SHORT[dt.getUTCDay()] || "";
    return {
        dayMonth: `${day} ${month}`,
        weekdayYear: `${weekday} ${year}`,
        full: `${day} ${month} ${year}`,
    };
}

function formatTodayDisplay() {
    const now = new Date();
    return `${now.getDate()} ${MONTHS_SHORT[now.getMonth()]} ${now.getFullYear()}`;
}

function formatInrWhole(amount) {
    const num = Number(amount || 0);
    if (!Number.isFinite(num)) {
        return "INR 0";
    }
    const hasFraction = Math.abs(num - Math.round(num)) > 0.001;
    const formatted = num.toLocaleString("en-IN", {
        minimumFractionDigits: hasFraction ? 2 : 0,
        maximumFractionDigits: hasFraction ? 2 : 0,
    });
    return `INR ${formatted}`;
}

function formatPropertyTypeLabel(propertyType) {
    const raw = String(propertyType || "").trim();
    if (!raw) return "Verified Stay";
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function cleanPolicyCopy(policy) {
    const raw = String(
        policy || "Flexible: Free cancellation up to 24 hours before check-in."
    )
        .replace(/\s*[—–]\s*/g, ": ")
        .replace(/\s+-\s+/g, ": ")
        .trim();
    const ended = /[.!?]$/.test(raw) ? raw : `${raw}.`;
    return `${ended} This policy was locked at the time of booking.`;
}

function sanitizePdfText(value, fallback = "-") {
    const str = String(value ?? "")
        .replace(/[\r\n\t]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return str || fallback;
}

function buildVerificationQrText(info) {
    const lines = [
        "STAYORA CONFIRMED",
        `Ref: ${info.shortRef}`,
        `Guest: ${info.guestName}`,
        `Property: ${info.hotelName}`,
        `Room: ${info.roomType} (${info.roomsLabel})`,
        `Guests: ${info.guestsCount}`,
        `Check-in: ${info.checkIn.full} (${info.checkInTime})`,
        `Check-out: ${info.checkOut.full} (${info.checkOutTime})`,
        `Stay: ${info.nightsLabel}`,
        `Total: ${info.totalFormatted} (Pay at property)`,
    ];
    return lines.join("\n");
}

function drawBrandMark(doc, x, y, width, color) {
    const scale = width / 44;
    doc.save();
    doc.translate(x, y);
    doc.scale(scale);
    doc.fillColor(color);
    doc.path("M9.6 30.8C9.9 21.4 13.1 14.4 18.8 11.1C15.2 15.2 13.4 21.7 13.2 30.8H9.6Z").fill();
    doc.path("M18.6 11.1C13.5 8.6 8.2 9.7 5 13.7C9.2 11.9 13.8 11.8 18 13Z").fill();
    doc.path("M18.3 11.1C20.2 7.4 23 6.9 25.5 8.3C22.8 8.7 20.5 10.1 18.8 12.6Z").fill();
    doc.path("M34.4 30.8C34.1 21.4 30.9 14.4 25.2 11.1C28.8 15.2 30.6 21.7 30.8 30.8H34.4Z").fill();
    doc.path("M25.4 11.1C30.5 8.6 35.8 9.7 39 13.7C34.8 11.9 30.2 11.8 26 13Z").fill();
    doc.path("M25.7 11.1C23.8 7.4 21 6.9 18.5 8.3C21.2 8.7 23.5 10.1 25.2 12.6Z").fill();
    doc.circle(22, 21.8, 3.6).fill();
    doc.roundedRect(7.5, 31.5, 29, 2.6, 1.3).fill();
    doc.restore();
}

function drawKeyValueRow(doc, { x, y, width, label, value, valueFont = "Helvetica", valueColor = COLORS.ink, divider = true, labelRatio = 0.40 }) {
    const labelWidth = Math.round(width * labelRatio);
    const valueWidth = width - labelWidth - 8;

    doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkMuted);
    const labelHeight = doc.heightOfString(label, { width: labelWidth });
    doc.text(label, x, y, { width: labelWidth });

    doc.font(valueFont).fontSize(8.5).fillColor(valueColor);
    const valHeight = doc.heightOfString(value, { width: valueWidth });
    doc.text(value, x + labelWidth + 8, y, { width: valueWidth, align: "right" });

    const rowBottom = y + Math.max(13, labelHeight, valHeight) + 6;
    if (divider) {
        doc.save()
            .moveTo(x, rowBottom)
            .lineTo(x + width, rowBottom)
            .lineWidth(0.5)
            .strokeColor(COLORS.hairlineLight)
            .stroke()
            .restore();
    }
    return rowBottom + 7;
}

/**
 * Builds a single-page A4 Booking Confirmation PDF as a Buffer.
 * @param {object} booking
 * @returns {Promise<Buffer>}
 */
export async function generateBookingConfirmationPdf(booking) {
    const bookingId = sanitizePdfText(booking.bookingId, "N/A");
    const shortRef = buildShortBookingRef(bookingId);
    const hotelName = sanitizePdfText(booking.hotelName, "Stayora Property");
    const address = sanitizePdfText(booking.address, "");
    const roomType = sanitizePdfText(booking.roomType, "Standard Room");
    const roomsCount = Math.max(1, Number(booking.roomsCount || 1));
    const guestsCount = Math.max(1, Number(booking.guests || 1));
    const checkIn = parseIsoDateParts(booking.checkIn);
    const checkOut = parseIsoDateParts(booking.checkOut);
    const checkInTime = sanitizePdfText(booking.checkInTime, "12:00 PM");
    const checkOutTime = sanitizePdfText(booking.checkOutTime, "11:00 AM");
    const guestName = sanitizePdfText(booking.guestName, "Stayora Guest");
    const guestEmail = sanitizePdfText(booking.guestEmail, "-");
    const hostName = sanitizePdfText(booking.hostName, "Stayora Host");
    const hostEmail = sanitizePdfText(booking.hostEmail, process.env.SUPPORT_EMAIL || "support@bookstayora.in");
    const supportEmail = sanitizePdfText(process.env.SUPPORT_EMAIL, "support@bookstayora.in");
    const orderRef = sanitizePdfText(booking.orderRef, shortRef);
    const issuedOn = sanitizePdfText(booking.issuedOn, formatTodayDisplay());
    const policyCopy = cleanPolicyCopy(booking.cancellationPolicy);

    let nights = Number(booking.nights || 0);
    if (!Number.isFinite(nights) || nights < 1) {
        const d1 = new Date(`${booking.checkIn}T00:00:00Z`);
        const d2 = new Date(`${booking.checkOut}T00:00:00Z`);
        const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
        nights = Number.isFinite(diff) && diff > 0 ? diff : 1;
    }

    const totalNum = Number(booking.totalPrice || 0);
    const totalFormatted = formatInrWhole(totalNum);
    const derivedRate =
        Number.isFinite(Number(booking.pricePerNight)) && Number(booking.pricePerNight) > 0
            ? Number(booking.pricePerNight)
            : Math.round(totalNum / (nights * roomsCount));

    const roomsLabel = `${roomsCount} ${roomsCount === 1 ? "Room" : "Rooms"}`;
    const nightsLabel = `${nights} ${nights === 1 ? "Night" : "Nights"}`;
    const guestsLabel = `${guestsCount} ${guestsCount === 1 ? "Guest" : "Guests"}`;
    const typeLabel = formatPropertyTypeLabel(booking.propertyType);
    const cityLabel = sanitizePdfText(booking.city, "");
    const eyebrow = cityLabel ? `${typeLabel}, ${cityLabel}` : typeLabel;

    const qrText = buildVerificationQrText({
        shortRef,
        guestName,
        hotelName,
        roomType,
        roomsLabel,
        guestsCount,
        checkIn,
        checkOut,
        checkInTime,
        checkOutTime,
        nightsLabel,
        totalFormatted,
    });

    const qrBuffer = await QRCode.toBuffer(qrText, {
        errorCorrectionLevel: "M",
        margin: 1,
        width: 240,
        color: {
            dark: COLORS.ink,
            light: COLORS.white,
        },
    });

    return await new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            margin: 44,
            info: {
                Title: `Stayora Booking Confirmation - ${shortRef}`,
                Author: "Stayora",
                Subject: `Booking Confirmation for ${hotelName}`,
                Creator: "Stayora",
            },
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        const pageW = doc.page.width;
        const pageH = doc.page.height;
        const left = 44;
        const right = pageW - 44;
        const contentW = right - left;

        // Warm Ivory Stationery Background
        doc.rect(0, 0, pageW, pageH).fill(COLORS.paper);

        // 1. Stationery Letterhead
        let y = 40;
        drawBrandMark(doc, left, y + 1, 30, COLORS.ink);

        doc.font("Times-Roman").fontSize(22).fillColor(COLORS.ink);
        doc.text("Stayora", left + 38, y - 1, { lineBreak: false });

        doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkMuted);
        doc.text("bookstayora.in", left + 39, y + 23, { lineBreak: false });

        // Right-aligned confirmation title + status
        doc.font("Times-Roman").fontSize(15).fillColor(COLORS.ink);
        doc.text("Booking Confirmation", left, y + 2, { width: contentW, align: "right" });

        const refText = `Ref: ${shortRef}`;
        doc.font("Courier").fontSize(8.5);
        const refW = doc.widthOfString(refText);
        doc.font("Helvetica-Bold").fontSize(8.5);
        const confW = doc.widthOfString("Confirmed");
        const pipeW = doc.widthOfString("  |  ");
        const statusStartX = right - refW - pipeW - confW - 10;
        const statusY = y + 23;

        doc.circle(statusStartX + 3, statusY + 4, 2.5).fill(COLORS.positive);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.positive);
        doc.text("Confirmed", statusStartX + 10, statusY, { lineBreak: false });
        doc.font("Helvetica").fontSize(8.5).fillColor("#c5bfb4");
        doc.text("  |  ", statusStartX + 10 + confW, statusY, { lineBreak: false });
        doc.font("Courier").fontSize(8.5).fillColor(COLORS.ink);
        doc.text(refText, right - refW, statusY, { lineBreak: false });

        // Engraved Double Stationery Rule
        y += 48;
        doc.moveTo(left, y).lineTo(right, y).lineWidth(1.4).strokeColor(COLORS.ink).stroke();
        doc.moveTo(left, y + 3.5).lineTo(right, y + 3.5).lineWidth(0.75).strokeColor(COLORS.bronzeRule).stroke();

        // 2. Property Title & Editorial Stay Dates Block
        y += 24;
        const heroLeftW = 278;
        const heroRightX = left + heroLeftW + 24;
        const heroRightW = right - heroRightX;

        let leftY = y;
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.bronze);
        doc.text(eyebrow, left, leftY, { width: heroLeftW });
        leftY += 15;

        doc.font("Times-Roman").fontSize(22).fillColor(COLORS.ink);
        doc.text(hotelName, left, leftY, { width: heroLeftW, lineGap: 2 });
        leftY = doc.y + 6;

        if (address) {
            doc.font("Helvetica").fontSize(9.5).fillColor(COLORS.inkSecondary);
            doc.text(address, left, leftY, { width: heroLeftW, lineGap: 2 });
            leftY = doc.y + 8;
        }

        doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.ink);
        doc.text(roomType, left, leftY, { width: heroLeftW });
        leftY = doc.y + 3;

        doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkMuted);
        doc.text(`${roomsLabel}, ${guestsLabel}`, left, leftY, { width: heroLeftW });
        leftY = doc.y;

        // Right column: Check-in / Check-out / Duration
        let rightY = y;
        const halfDateW = Math.floor((heroRightW - 14) / 2);
        const col2X = heroRightX + halfDateW + 14;

        doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkMuted);
        doc.text("Check-in", heroRightX, rightY, { width: halfDateW });
        doc.text("Check-out", col2X, rightY, { width: halfDateW });

        doc.font("Times-Roman").fontSize(19).fillColor(COLORS.ink);
        doc.text(checkIn.dayMonth, heroRightX, rightY + 13, { width: halfDateW });
        doc.text(checkOut.dayMonth, col2X, rightY + 13, { width: halfDateW });

        doc.font("Helvetica").fontSize(8).fillColor(COLORS.inkSecondary);
        doc.text(`${checkIn.weekdayYear}`, heroRightX, rightY + 37, { width: halfDateW });
        doc.text(`After ${checkInTime}`, heroRightX, rightY + 49, { width: halfDateW });

        doc.text(`${checkOut.weekdayYear}`, col2X, rightY + 37, { width: halfDateW });
        doc.text(`Before ${checkOutTime}`, col2X, rightY + 49, { width: halfDateW });

        // Subtle inner vertical divider between Check-in and Check-out
        doc.moveTo(heroRightX + halfDateW + 5, rightY + 2)
            .lineTo(heroRightX + halfDateW + 5, rightY + 60)
            .lineWidth(0.5)
            .strokeColor(COLORS.hairline)
            .stroke();

        rightY += 70;
        doc.moveTo(heroRightX, rightY).lineTo(right, rightY).lineWidth(0.5).strokeColor(COLORS.hairline).stroke();
        rightY += 9;

        doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkMuted);
        doc.text("Stay Duration", heroRightX, rightY, { width: 85, lineBreak: false });
        doc.font("Courier-Bold").fontSize(8.5).fillColor(COLORS.ink);
        doc.text(`${nightsLabel}, ${roomsLabel}`, heroRightX, rightY, { width: heroRightW, align: "right" });
        rightY += 14;

        const heroBottom = Math.max(leftY, rightY) + 18;
        // Vertical divider separating Property block & Dates block
        doc.moveTo(left + heroLeftW + 12, y)
            .lineTo(left + heroLeftW + 12, heroBottom - 16)
            .lineWidth(0.6)
            .strokeColor(COLORS.hairline)
            .stroke();

        doc.moveTo(left, heroBottom).lineTo(right, heroBottom).lineWidth(0.75).strokeColor(COLORS.hairline).stroke();

        // 3. Two-Column Print Ledger: Reservation Details | Price Breakdown
        y = heroBottom + 20;
        const colGap = 28;
        const colW = Math.floor((contentW - colGap) / 2);
        const rightColX = left + colW + colGap;

        // Left: Reservation Details
        let ledgerLeftY = y;
        doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.bronze);
        doc.text("Reservation Details", left, ledgerLeftY);
        ledgerLeftY += 18;

        ledgerLeftY = drawKeyValueRow(doc, {
            x: left, y: ledgerLeftY, width: colW,
            label: "Guest Name", value: guestName, valueFont: "Helvetica-Bold",
        });
        ledgerLeftY = drawKeyValueRow(doc, {
            x: left, y: ledgerLeftY, width: colW,
            label: "Guest Email", value: guestEmail, valueFont: "Courier",
        });
        ledgerLeftY = drawKeyValueRow(doc, {
            x: left, y: ledgerLeftY, width: colW,
            label: "Host Name", value: hostName, valueFont: "Helvetica-Bold",
        });
        ledgerLeftY = drawKeyValueRow(doc, {
            x: left, y: ledgerLeftY, width: colW,
            label: "Host Contact", value: hostEmail, valueFont: "Courier",
        });
        ledgerLeftY = drawKeyValueRow(doc, {
            x: left, y: ledgerLeftY, width: colW,
            label: "Booking Date", value: issuedOn, valueFont: "Courier", divider: false,
        });

        // Right: Price Breakdown
        let ledgerRightY = y;
        doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.bronze);
        doc.text("Price Breakdown", rightColX, ledgerRightY, { width: 110, lineBreak: false });
        doc.font("Helvetica").fontSize(8).fillColor(COLORS.inkMuted);
        doc.text("Pay at property (Cash)", rightColX, ledgerRightY + 0.5, { width: colW, align: "right" });
        ledgerRightY += 18;

        const rateLine = `${formatInrWhole(derivedRate)} x ${nights} ${nights === 1 ? "night" : "nights"} x ${roomsCount} ${roomsCount === 1 ? "room" : "rooms"}`;
        ledgerRightY = drawKeyValueRow(doc, {
            x: rightColX, y: ledgerRightY, width: colW,
            label: rateLine, value: totalFormatted, valueFont: "Courier", labelRatio: 0.62,
        });
        ledgerRightY = drawKeyValueRow(doc, {
            x: rightColX, y: ledgerRightY, width: colW,
            label: "Stayora Platform Fee", value: "INR 0", valueFont: "Courier", valueColor: COLORS.positive, labelRatio: 0.62,
        });
        ledgerRightY = drawKeyValueRow(doc, {
            x: rightColX, y: ledgerRightY, width: colW,
            label: "Order Reference", value: orderRef, valueFont: "Courier", valueColor: COLORS.inkSecondary, divider: false, labelRatio: 0.44,
        });

        // Formal Double-Underlined Accounting Total
        ledgerRightY += 4;
        doc.moveTo(rightColX, ledgerRightY).lineTo(rightColX + colW, ledgerRightY).lineWidth(1.2).strokeColor(COLORS.ink).stroke();
        ledgerRightY += 10;

        doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.ink);
        doc.text("Total Payable (INR)", rightColX, ledgerRightY + 2, { width: 120, lineBreak: false });
        doc.font("Courier-Bold").fontSize(14).fillColor(COLORS.ink);
        doc.text(totalFormatted, rightColX, ledgerRightY, { width: colW, align: "right" });

        ledgerRightY += 22;
        doc.moveTo(rightColX, ledgerRightY).lineTo(rightColX + colW, ledgerRightY).lineWidth(0.75).strokeColor(COLORS.ink).stroke();
        doc.moveTo(rightColX, ledgerRightY + 2.5).lineTo(rightColX + colW, ledgerRightY + 2.5).lineWidth(0.75).strokeColor(COLORS.ink).stroke();

        const ledgerBottom = Math.max(ledgerLeftY, ledgerRightY + 6) + 16;
        doc.moveTo(left, ledgerBottom).lineTo(right, ledgerBottom).lineWidth(0.75).strokeColor(COLORS.hairline).stroke();

        // 4. Cancellation Policy & Important Information
        y = ledgerBottom + 18;
        let infoLeftY = y;
        doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.ink);
        doc.text("Cancellation Policy", left, infoLeftY, { width: colW });
        infoLeftY += 14;
        doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkSecondary);
        doc.text(policyCopy, left, infoLeftY, { width: colW, lineGap: 3 });
        infoLeftY = doc.y;

        let infoRightY = y;
        doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.ink);
        doc.text("Important Information", rightColX, infoRightY, { width: colW });
        infoRightY += 14;
        doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkSecondary);

        const bullets = [
            "Carry a valid government-issued photo ID for all guests at check-in.",
            "Early check-in or late check-out is subject to property availability.",
            `For support, email ${supportEmail}.`,
        ];
        for (const bullet of bullets) {
            doc.circle(rightColX + 3, infoRightY + 4, 1.5).fill(COLORS.inkSecondary);
            doc.text(bullet, rightColX + 10, infoRightY, { width: colW - 10, lineGap: 2 });
            infoRightY = doc.y + 4;
        }

        const infoBottom = Math.max(infoLeftY, infoRightY) + 16;
        doc.moveTo(left, infoBottom).lineTo(right, infoBottom).lineWidth(0.75).strokeColor(COLORS.hairline).stroke();

        // 5. Quick Check-in Verification QR Code Block
        y = infoBottom + 20;
        const qrBoxSize = 112;
        const qrImgSize = 90;
        const qrBoxX = right - qrBoxSize;
        const qrTextW = qrBoxX - left - 24;

        doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.ink);
        doc.text("Quick Check-in QR Code", left, y + 10, { width: qrTextW });

        doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.inkSecondary);
        doc.text(
            "Scan this QR code at reception with any smartphone camera to view confirmed booking details including reference ID, guest name, stay dates, and room count.",
            left,
            y + 26,
            { width: qrTextW, lineGap: 3 }
        );

        doc.font("Courier").fontSize(8).fillColor(COLORS.inkMuted);
        doc.text(`Booking ID: ${bookingId}`, left, doc.y + 10, { width: qrTextW });

        // Crisp QR Code Plaque
        const plaqueH = qrImgSize + 28;
        doc.roundedRect(qrBoxX, y, qrBoxSize, plaqueH, 4)
            .fillAndStroke(COLORS.white, COLORS.hairline);

        doc.image(qrBuffer, qrBoxX + (qrBoxSize - qrImgSize) / 2, y + 8, {
            width: qrImgSize,
            height: qrImgSize,
        });

        doc.font("Courier-Bold").fontSize(8.5).fillColor(COLORS.ink);
        doc.text(shortRef, qrBoxX, y + qrImgSize + 13, { width: qrBoxSize, align: "center" });

        // 6. Quiet Document Colophon Footer (always stays on page 1)
        const footerY = Math.min(Math.max(y + plaqueH + 22, pageH - 68), pageH - 62);
        doc.moveTo(left, footerY).lineTo(right, footerY).lineWidth(0.5).strokeColor(COLORS.hairline).stroke();

        doc.font("Helvetica").fontSize(8).fillColor(COLORS.inkMuted);
        doc.text(
            "This is a computer-generated booking confirmation. No signature required.",
            left,
            footerY + 10,
            { width: contentW - 100, lineBreak: false }
        );
        doc.font("Courier").fontSize(8).fillColor(COLORS.inkSecondary);
        doc.text("bookstayora.in", left, footerY + 10, { width: contentW, align: "right", lineBreak: false });

        doc.end();
    });
}
