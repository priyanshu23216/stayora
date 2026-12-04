import express from "express";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import db from "../config/db.js";
import redis from "../config/redis.js";
import { isLoggedIn, isGuest, isValidUuid } from "../middlewares/auth.js";
import { sendBookingConfirmation } from "../utils/mailer.js";
import { bookingSchema } from "../utils/validator.js";
import { atomicIncrWithExpiry } from "../utils/redisHelpers.js";
import { formatDisplayDate } from "../utils/cancellationPolicy.js";

const bookingRouter = express.Router();

const MAX_STAY_NIGHTS = 60;                // Max nights in a single booking
const MAX_ADVANCE_BOOKING_DAYS = 365;      // Cannot book more than 1 year in advance
const MAX_ACTIVE_BOOKINGS = 15;            // Max upcoming bookings allowed per user
const CHECKOUT_TTL_SECONDS = 600;          // 10 minutes to complete checkout

// Protect all /bookings/* routes: user must be logged in as a guest or host
bookingRouter.use(isLoggedIn, isGuest);

// Helper 1: Format a JS Date as "YYYY-MM-DD" in local time
function formatDate(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

// Helper 2: Convert MySQL TIME ("13:00:00") into readable 12-hour format ("1:00 PM")
function formatTime12Hour(timeString, fallback) {
    const raw = String(timeString || fallback || "13:00:00");
    const parts = raw.split(":");
    const hour24 = Number(parts[0]);
    const minute = String(Number(parts[1]) || 0).padStart(2, "0");

    if (!Number.isFinite(hour24)) {
        return raw;
    }

    const period = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${hour12}:${minute} ${period}`;
}

// Helper 3: Format INR currency cleanly (e.g. "19,500.00")
function formatInr(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

// Helper 4: Check every single night between checkIn and checkOut, and find the busiest night.
// Example: If room has 2 units, Guest A booked Dec 1-3 and Guest B booked Dec 3-5,
// then on any single night between Dec 1-5 only 1 unit is occupied -> so Guest C CAN still book Dec 1-5!
export function getPeakNightlyOccupancy(overlappingBookings, checkInStr, nights) {
    const currentDate = new Date(`${checkInStr}T00:00:00`);
    let busiestNightCount = 0;

    for (let i = 0; i < nights; i++) {
        const currentNight = formatDate(currentDate);
        let roomsUsedThisNight = 0;

        for (let booking of overlappingBookings) {
            if (booking.CHECK_IN_DATE <= currentNight && booking.CHECK_OUT_DATE > currentNight) {
                roomsUsedThisNight += Number(booking.rooms_count || 1);
            }
        }

        if (roomsUsedThisNight > busiestNightCount) {
            busiestNightCount = roomsUsedThisNight;
        }

        // Move to the next calendar day
        currentDate.setDate(currentDate.getDate() + 1);
    }

    return busiestNightCount;
}

// Rate limiter: Max 10 booking attempts per 15 minutes per user
async function bookingRateLimiter(req, res, next) {
    try {
        const redisKey = `booking:create:${req.user.ID}:${req.ip}`;
        const attempts = await atomicIncrWithExpiry(redisKey, 900);

        if (attempts > 10) {
            req.flash("error", "Too many booking attempts. Please wait 15 minutes before trying again.");
            return res.redirect("/listings");
        }
        return next();
    } catch (err) {
        return next(err);
    }
}

// 1. GET /bookings/new/:roomId -> Show booking details page for a specific room
bookingRouter.get("/new/:roomId", async (req, res, next) => {
    try {
        const roomId = req.params.roomId;
        if (!isValidUuid(roomId)) {
            req.flash("error", "Room not found.");
            return res.redirect("/listings");
        }

        const roomResult = await db.execute(
            `SELECT rooms.*,
                    properties.ID AS property_id,
                    properties.title AS property_title,
                    properties.image AS property_image,
                    properties.location AS property_location,
                    properties.city AS property_city,
                    properties.state AS property_state,
                    properties.check_in_time,
                    properties.check_out_time,
                    properties.cancellation_policy,
                    properties.AVAILABILITY_STATUS,
                    properties.verification_status,
                    properties.HOST_ID
             FROM rooms
             JOIN properties ON rooms.property_id = properties.ID
             WHERE rooms.ID = ?`,
            [roomId]
        );
        const roomRows = roomResult[0];

        if (roomRows.length === 0) {
            req.flash("error", "Room not found.");
            return res.redirect("/listings");
        }

        const room = roomRows[0];

        if (room.verification_status !== "approved") {
            req.flash("error", "This property is not available for booking.");
            return res.redirect("/listings");
        }

        if (room.AVAILABILITY_STATUS !== "available" || room.TOTAL_ROOMS < 1) {
            req.flash("error", "This property is currently unavailable for booking.");
            return res.redirect(`/listings/${room.property_id}`);
        }

        // Prevent host from booking their own property
        if (room.HOST_ID === req.user.ID) {
            req.flash("error", "You cannot book your own property.");
            return res.redirect(`/listings/${room.property_id}`);
        }

        const imageResult = await db.execute(
            `SELECT IMAGE_URL FROM room_images WHERE ROOM_ID = ? LIMIT 1`,
            [roomId]
        );

        let roomImage = room.property_image;
        if (imageResult[0].length > 0) {
            roomImage = imageResult[0][0].IMAGE_URL;
        }

        const today = formatDate(new Date());

        return res.render("bookings/new", {
            title: `Book ${room.ROOM_TYPE}`,
            room: room,
            roomImage: roomImage,
            today: today,
        });
    } catch (err) {
        return next(err);
    }
});

// 2. POST /bookings/new/:roomId -> Validate dates & room availability, then redirect to payment checkout (NO DB insert yet)
bookingRouter.post("/new/:roomId", async (req, res, next) => {
    try {
        const roomId = req.params.roomId;
        if (!isValidUuid(roomId)) {
            req.flash("error", "Invalid room selected.");
            return res.redirect("/listings");
        }

        // Step 1: Validate checkIn, checkOut, roomsCount, and guests using Zod
        const validation = bookingSchema.safeParse(req.body);
        if (!validation.success) {
            req.flash("error", validation.error.issues[0].message);
            return res.redirect(`/bookings/new/${roomId}`);
        }

        const checkIn = validation.data.checkIn;
        const checkOut = validation.data.checkOut;
        const roomsCount = validation.data.roomsCount;
        const guests = validation.data.guests;

        // Step 2: Check date logic (no past dates, checkOut > checkIn, max 60 nights, max 365 days advance)
        const now = new Date();
        const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const checkInDate = new Date(`${checkIn}T00:00:00`);
        const checkOutDate = new Date(`${checkOut}T00:00:00`);

        if (checkInDate < todayDate) {
            req.flash("error", "Check-in date cannot be in the past.");
            return res.redirect(`/bookings/new/${roomId}`);
        }

        if (checkOutDate <= checkInDate) {
            req.flash("error", "Check-out date must be after check-in date.");
            return res.redirect(`/bookings/new/${roomId}`);
        }

        const oneDayMs = 1000 * 60 * 60 * 24;
        const nights = Math.round((checkOutDate - checkInDate) / oneDayMs);
        const daysInAdvance = Math.round((checkInDate - todayDate) / oneDayMs);

        if (nights > MAX_STAY_NIGHTS) {
            req.flash("error", `Stays cannot exceed ${MAX_STAY_NIGHTS} nights per booking.`);
            return res.redirect(`/bookings/new/${roomId}`);
        }

        if (daysInAdvance > MAX_ADVANCE_BOOKING_DAYS) {
            req.flash("error", `Bookings can only be made up to ${MAX_ADVANCE_BOOKING_DAYS} days in advance.`);
            return res.redirect(`/bookings/new/${roomId}`);
        }

        // Step 3: Fetch room and property details
        const roomResult = await db.execute(
            `SELECT rooms.*,
                    properties.title AS property_title,
                    properties.location AS property_location,
                    properties.city AS property_city,
                    properties.state AS property_state,
                    properties.AVAILABILITY_STATUS,
                    properties.verification_status,
                    properties.HOST_ID,
                    properties.check_in_time,
                    properties.check_out_time,
                    properties.cancellation_policy
             FROM rooms
             JOIN properties ON rooms.property_id = properties.ID
             WHERE rooms.ID = ?`,
            [roomId]
        );

        if (roomResult[0].length === 0) {
            req.flash("error", "Room not found.");
            return res.redirect("/listings");
        }

        const room = roomResult[0][0];

        if (room.verification_status !== "approved" || room.AVAILABILITY_STATUS !== "available" || room.TOTAL_ROOMS < 1) {
            req.flash("error", "This property is currently not available for booking.");
            return res.redirect(`/listings/${room.property_id}`);
        }

        if (room.HOST_ID === req.user.ID) {
            req.flash("error", "You cannot book your own property.");
            return res.redirect(`/listings/${room.property_id}`);
        }

        // Reject same-day booking if check-in time for today has already passed
        const timeParts = String(room.check_in_time || "13:00:00").split(":");
        const checkInDateTime = new Date(checkInDate.getTime());
        checkInDateTime.setHours(Number(timeParts[0]) || 13, Number(timeParts[1]) || 0, 0, 0);

        if (now >= checkInDateTime) {
            req.flash("error", "Check-in time for today has already passed. Please select a future date.");
            return res.redirect(`/bookings/new/${roomId}`);
        }

        const maxGuests = Number(room.CAPACITY) * roomsCount;
        if (guests > maxGuests) {
            req.flash("error", `Maximum ${maxGuests} guests are allowed for ${roomsCount} room(s).`);
            return res.redirect(`/bookings/new/${roomId}`);
        }

        // Step 4: Prevent one user from hoarding too many active upcoming bookings
        const userActiveResult = await db.execute(
            `SELECT COUNT(*) AS activeCount
             FROM bookings
             WHERE USER_ID = ?
               AND STATUS IN ('pending', 'confirmed')
               AND CHECK_OUT_DATE >= ?`,
            [req.user.ID, formatDate(todayDate)]
        );
        if (Number(userActiveResult[0][0].activeCount) >= MAX_ACTIVE_BOOKINGS) {
            req.flash("error", `You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Please complete or cancel one first.`);
            return res.redirect("/guest/dashboard");
        }

        // Step 5: Prevent accidental duplicate booking within 2 minutes
        const duplicateResult = await db.execute(
            `SELECT ID FROM bookings
             WHERE USER_ID = ?
               AND ROOM_ID = ?
               AND CHECK_IN_DATE = ?
               AND CHECK_OUT_DATE = ?
               AND STATUS IN ('pending', 'confirmed')
               AND CREATED_AT >= (NOW() - INTERVAL 2 MINUTE)
             LIMIT 1`,
            [req.user.ID, roomId, checkIn, checkOut]
        );
        if (duplicateResult[0].length > 0) {
            req.flash("error", "A matching booking was just submitted. Please check your dashboard.");
            return res.redirect("/guest/dashboard");
        }

        // Step 6: Check peak room occupancy across every single night in [checkIn, checkOut)
        const overlapResult = await db.execute(
            `SELECT CHECK_IN_DATE, CHECK_OUT_DATE, rooms_count
             FROM bookings
             WHERE ROOM_ID = ?
               AND STATUS IN ('pending', 'confirmed')
               AND CHECK_IN_DATE < ?
               AND CHECK_OUT_DATE > ?`,
            [roomId, checkOut, checkIn]
        );

        const peakOccupied = getPeakNightlyOccupancy(overlapResult[0], checkIn, nights);
        const availableRooms = Number(room.TOTAL_ROOMS) - peakOccupied;
        if (roomsCount > availableRooms) {
            const message =
                availableRooms <= 0
                    ? "Sorry, this room is sold out for one or more of the selected dates. Please try different dates."
                    : `Only ${availableRooms} room(s) available for the selected dates. Please select fewer rooms or try different dates.`;
            req.flash("error", message);
            return res.redirect(`/bookings/new/${roomId}`);
        }

        // Step 7: All checks passed -> save temporary checkout data in Redis (10 min TTL) and redirect to payment gateway
        const totalAmount = Number((nights * Number(room.PRICE_PER_NIGHT) * roomsCount).toFixed(2));
        const checkoutToken = crypto.randomBytes(16).toString("hex");
        const orderId = `STY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
        const checkoutKey = `checkout:${req.user.ID}:${checkoutToken}`;
        const locationLabel = [room.property_city || room.property_location, room.property_state]
            .filter(Boolean)
            .join(", ");

        const checkoutData = {
            token: checkoutToken,
            orderId: orderId,
            roomId: roomId,
            propertyId: room.property_id,
            propertyTitle: room.property_title,
            propertyLocation: locationLabel,
            roomType: room.ROOM_TYPE,
            pricePerNight: Number(room.PRICE_PER_NIGHT),
            checkIn: checkIn,
            checkOut: checkOut,
            checkInTime: room.check_in_time || "13:00:00",
            checkOutTime: room.check_out_time || "11:00:00",
            nights: nights,
            roomsCount: roomsCount,
            guests: guests,
            totalAmount: totalAmount,
            cancellationPolicy:
                room.cancellation_policy || "Flexible - Free cancellation up to 24 hours before check-in",
        };

        await redis.set(checkoutKey, JSON.stringify(checkoutData), "EX", CHECKOUT_TTL_SECONDS);

        return res.redirect(`/bookings/checkout/${checkoutToken}`);
    } catch (err) {
        return next(err);
    }
});

// 3. GET /bookings/checkout/:token -> Render standalone dark Payment Gateway page
bookingRouter.get("/checkout/:token", async (req, res, next) => {
    try {
        const checkoutKey = `checkout:${req.user.ID}:${req.params.token}`;
        const rawData = await redis.get(checkoutKey);

        if (!rawData) {
            req.flash("error", "Your checkout session is invalid or has expired. Please try again.");
            return res.redirect("/listings");
        }

        const pending = JSON.parse(rawData);
        const remainingSeconds = await redis.ttl(checkoutKey);

        return res.render("bookings/checkout", {
            layout: false,
            title: "Secure Checkout",
            checkout: pending,
            remainingSeconds: remainingSeconds > 0 ? remainingSeconds : CHECKOUT_TTL_SECONDS,
            formattedTotal: formatInr(pending.totalAmount),
            formattedRate: Number(pending.pricePerNight).toLocaleString("en-IN"),
            checkInDisplay: formatDisplayDate(pending.checkIn),
            checkOutDisplay: formatDisplayDate(pending.checkOut),
            checkInTimeDisplay: formatTime12Hour(pending.checkInTime, "13:00:00"),
            checkOutTimeDisplay: formatTime12Hour(pending.checkOutTime, "11:00:00"),
        });
    } catch (err) {
        return next(err);
    }
});

// 4. POST /bookings/checkout/:token/cancel -> Delete Redis checkout key and return to room booking page
bookingRouter.post("/checkout/:token/cancel", async (req, res, next) => {
    try {
        const checkoutKey = `checkout:${req.user.ID}:${req.params.token}`;
        const rawData = await redis.get(checkoutKey);

        if (!rawData) {
            return res.redirect("/listings");
        }

        const pending = JSON.parse(rawData);
        await redis.del(checkoutKey);

        return res.redirect(`/bookings/new/${pending.roomId}`);
    } catch (err) {
        return next(err);
    }
});

// 5. POST /bookings/checkout/:token/confirm -> Re-verify availability with row lock, INSERT into bookings & payments
bookingRouter.post("/checkout/:token/confirm", bookingRateLimiter, async (req, res, next) => {
    const checkoutKey = `checkout:${req.user.ID}:${req.params.token}`;
    let pending;

    try {
        const rawData = await redis.get(checkoutKey);
        if (!rawData) {
            req.flash("error", "Your checkout session is invalid or has expired. Please book again.");
            return res.redirect("/listings");
        }
        pending = JSON.parse(rawData);
    } catch (err) {
        return next(err);
    }

    // Only Pay on Arrival (cash) is enabled right now
    if (req.body.paymentMethod !== "cash") {
        req.flash("error", "Selected payment method is not available yet. Please use Pay on Arrival.");
        return res.redirect(`/bookings/checkout/${pending.token}`);
    }

    if (req.body.agreeTerms !== "on") {
        req.flash("error", "Please confirm the pay-on-arrival agreement before completing your booking.");
        return res.redirect(`/bookings/checkout/${pending.token}`);
    }

    const { roomId, checkIn, checkOut, roomsCount, guests, nights, orderId } = pending;

    const now = new Date();
    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const checkInDate = new Date(`${checkIn}T00:00:00`);

    // Step 1: Start a MySQL transaction on 1 dedicated connection
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // Step 2: Lock this room row (FOR UPDATE) so 2 users cannot double-book the last room at the same time
        const roomResult = await connection.execute(
            `SELECT rooms.*,
                    properties.title AS property_title,
                    properties.PROPERTY_TYPE AS property_type,
                    properties.location AS property_location,
                    properties.city AS property_city,
                    properties.state AS property_state,
                    properties.pincode AS property_pincode,
                    properties.latitude AS property_latitude,
                    properties.longitude AS property_longitude,
                    properties.AVAILABILITY_STATUS,
                    properties.verification_status,
                    properties.HOST_ID,
                    properties.check_in_time,
                    properties.check_out_time,
                    properties.cancellation_policy
             FROM rooms
             JOIN properties ON rooms.property_id = properties.ID
             WHERE rooms.ID = ?
             FOR UPDATE`,
            [roomId]
        );

        if (roomResult[0].length === 0) {
            await connection.rollback();
            await redis.del(checkoutKey);
            req.flash("error", "Room not found.");
            return res.redirect("/listings");
        }

        const room = roomResult[0][0];

        if (room.verification_status !== "approved" || room.AVAILABILITY_STATUS !== "available" || room.TOTAL_ROOMS < 1) {
            await connection.rollback();
            await redis.del(checkoutKey);
            req.flash("error", "This property is currently not available for booking.");
            return res.redirect(`/listings/${room.property_id}`);
        }

        if (room.HOST_ID === req.user.ID) {
            await connection.rollback();
            await redis.del(checkoutKey);
            req.flash("error", "You cannot book your own property.");
            return res.redirect(`/listings/${room.property_id}`);
        }

        // Re-check same-day check-in time in case the clock passed check-in during checkout
        const timeParts = String(room.check_in_time || "13:00:00").split(":");
        const checkInDateTime = new Date(checkInDate.getTime());
        checkInDateTime.setHours(Number(timeParts[0]) || 13, Number(timeParts[1]) || 0, 0, 0);

        if (now >= checkInDateTime) {
            await connection.rollback();
            await redis.del(checkoutKey);
            req.flash("error", "Check-in time for today has already passed. Please select a future date.");
            return res.redirect(`/bookings/new/${roomId}`);
        }

        const maxGuests = Number(room.CAPACITY) * roomsCount;
        if (guests > maxGuests) {
            await connection.rollback();
            await redis.del(checkoutKey);
            req.flash("error", `Maximum ${maxGuests} guests are allowed for ${roomsCount} room(s).`);
            return res.redirect(`/bookings/new/${roomId}`);
        }

        // Step 3: Re-check active upcoming bookings limit
        const userActiveResult = await connection.execute(
            `SELECT COUNT(*) AS activeCount
             FROM bookings
             WHERE USER_ID = ?
               AND STATUS IN ('pending', 'confirmed')
               AND CHECK_OUT_DATE >= ?`,
            [req.user.ID, formatDate(todayDate)]
        );
        if (Number(userActiveResult[0][0].activeCount) >= MAX_ACTIVE_BOOKINGS) {
            await connection.rollback();
            await redis.del(checkoutKey);
            req.flash("error", `You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Please complete or cancel one first.`);
            return res.redirect("/guest/dashboard");
        }

        // Step 4: Re-check 2-minute duplicate booking protection
        const duplicateResult = await connection.execute(
            `SELECT ID FROM bookings
             WHERE USER_ID = ?
               AND ROOM_ID = ?
               AND CHECK_IN_DATE = ?
               AND CHECK_OUT_DATE = ?
               AND STATUS IN ('pending', 'confirmed')
               AND CREATED_AT >= (NOW() - INTERVAL 2 MINUTE)
             LIMIT 1`,
            [req.user.ID, roomId, checkIn, checkOut]
        );
        if (duplicateResult[0].length > 0) {
            await connection.rollback();
            await redis.del(checkoutKey);
            req.flash("error", "A matching booking was just submitted. Please check your dashboard.");
            return res.redirect("/guest/dashboard");
        }

        // Step 5: Re-check peak occupancy inside the lock (prevents race condition if another user booked first)
        const overlapResult = await connection.execute(
            `SELECT CHECK_IN_DATE, CHECK_OUT_DATE, rooms_count
             FROM bookings
             WHERE ROOM_ID = ?
               AND STATUS IN ('pending', 'confirmed')
               AND CHECK_IN_DATE < ?
               AND CHECK_OUT_DATE > ?`,
            [roomId, checkOut, checkIn]
        );

        const peakOccupied = getPeakNightlyOccupancy(overlapResult[0], checkIn, nights);
        const availableRooms = Number(room.TOTAL_ROOMS) - peakOccupied;
        if (roomsCount > availableRooms) {
            await connection.rollback();
            await redis.del(checkoutKey);
            const message =
                availableRooms <= 0
                    ? "Sorry, this room was just booked by another guest for your dates. Please try different dates."
                    : `Only ${availableRooms} room(s) left for your selected dates. Please select fewer rooms or try different dates.`;
            req.flash("error", message);
            return res.redirect(`/bookings/new/${roomId}`);
        }

        // Step 6: Calculate final price fresh from DB and insert into bookings + payments
        const totalAmount = Number((nights * Number(room.PRICE_PER_NIGHT) * roomsCount).toFixed(2));
        const bookingId = uuidv4();
        const paymentId = uuidv4();
        const policySnapshot =
            room.cancellation_policy || "Flexible - Free cancellation up to 24 hours before check-in";

        await connection.execute(
            `INSERT INTO bookings (ID, USER_ID, ROOM_ID, CHECK_IN_DATE, CHECK_OUT_DATE, GUESTS, rooms_count, TOTAL_AMOUNT, STATUS, cancellation_policy)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [bookingId, req.user.ID, roomId, checkIn, checkOut, guests, roomsCount, totalAmount, "confirmed", policySnapshot]
        );

        await connection.execute(
            `INSERT INTO payments (ID, BOOKING_ID, AMOUNT, PAYMENT_METHOD, PAYMENT_STATUS, TRANSACTION_ID)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [paymentId, bookingId, totalAmount, "cash", "pending", orderId]
        );

        // Step 7: Commit transaction, release row lock, and delete Redis checkout key
        await connection.commit();
        await redis.del(checkoutKey);

        // Step 8: Send confirmation email in background (never fails an already-committed booking)
        db.execute(`SELECT NAME, EMAIL FROM users WHERE ID = ?`, [room.HOST_ID])
            .then(([hostRows]) => {
                let host = { NAME: "Stayora Host", EMAIL: process.env.SUPPORT_EMAIL || "support@bookstayora.in" };
                if (hostRows.length > 0) {
                    host = hostRows[0];
                }
                const hasCoords =
                    room.property_latitude !== null &&
                    room.property_latitude !== undefined &&
                    room.property_longitude !== null &&
                    room.property_longitude !== undefined &&
                    Number.isFinite(Number(room.property_latitude)) &&
                    Number.isFinite(Number(room.property_longitude));
                const fullAddress = [
                    room.property_location,
                    room.property_city,
                    room.property_state,
                    room.property_pincode,
                ]
                    .filter(Boolean)
                    .join(", ");
                const mapsQuery = hasCoords
                    ? `${Number(room.property_latitude)},${Number(room.property_longitude)}`
                    : [room.property_title, fullAddress].filter(Boolean).join(", ");
                const directionsUrl = mapsQuery
                    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
                    : "";

                return sendBookingConfirmation(req.user.EMAIL, {
                    bookingId: bookingId,
                    hotelName: room.property_title,
                    propertyType: room.property_type,
                    city: room.property_city,
                    address: fullAddress,
                    directionsUrl: directionsUrl,
                    roomType: room.ROOM_TYPE,
                    roomsCount: roomsCount,
                    nights: nights,
                    pricePerNight: Number(room.PRICE_PER_NIGHT),
                    checkIn: checkIn,
                    checkOut: checkOut,
                    checkInTime: formatTime12Hour(room.check_in_time, "12:00:00"),
                    checkOutTime: formatTime12Hour(room.check_out_time, "11:00:00"),
                    guests: guests,
                    totalPrice: totalAmount,
                    guestName: req.user.NAME,
                    guestEmail: req.user.EMAIL,
                    hostName: host.NAME,
                    hostEmail: host.EMAIL,
                    cancellationPolicy: policySnapshot,
                    orderRef: orderId,
                });
            })
            .catch((emailErr) => {
                console.error("Booking confirmation email error:", emailErr);
            });

        req.session.bookingConfirmed = {
            bookingRef: bookingId.slice(0, 8).toUpperCase(),
            hotelName: room.property_title,
            roomType: room.ROOM_TYPE,
            roomsCount,
            nights,
            guests,
            checkIn: formatDisplayDate(checkIn),
            checkOut: formatDisplayDate(checkOut),
            totalAmount: totalAmount.toLocaleString("en-IN"),
            email: req.user.EMAIL,
        };
        return res.redirect("/guest/dashboard");
    } catch (err) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rbErr) {
                console.error("Booking rollback error:", rbErr);
            }
        }
        return next(err);
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// Error-handling middleware for booking routes
bookingRouter.use((err, req, res, next) => {
    console.error("Booking route error:", err);
    req.flash("error", "Something went wrong with your booking. Please try again.");
    return res.redirect("/listings");
});

export default bookingRouter;
