const express = require("express");
const Admin = require("../models/AdminModel");
const router = express.Router();
const nodemailer = require("nodemailer");
const bcrypt = require("bcrypt");

// Temporary store for OTPs (In-memory)
let otpStore = {};

// Gmail Transporter Setup (using environment variables for security)
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER || "anuraggupta8630@gmail.com", 
        pass: process.env.EMAIL_PASS || "ftnl uwol hzcu lyos",   
    },
});

// ==============================
// 1. OTP SENDING ROUTE
// ==============================
router.post("/send-otp", async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ success: false, msg: "Email is required" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[email] = { 
        otp, 
        expires: Date.now() + 300000 // 5 mins expiry
    }; 

    try {
        await transporter.sendMail({
            from: '"Attendance System" <anuraggupta8630@gmail.com>',
            to: email,
            subject: "Admin Registration OTP",
            html: `<h3>Admin Verification</h3>
                   <p>Your registration OTP is: <b>${otp}</b></p>
                   <p>This code will expire in 5 minutes.</p>`,
        });
        res.status(200).json({ success: true, msg: "OTP sent successfully! Check your email." });
    } catch (err) {
        console.error("Mail Error:", err);
        res.status(500).json({ success: false, msg: "Failed to send email" });
    }
});

// Middleware to check login
function isAdminLoggedIn(req, res, next) {
    if (!req.session.admin) {
        return res.redirect("/admin");
    }
    next();
}

// GET Admin Page
router.get("/", (req, res) => {
    const showRegister = req.query.register === "true";
    res.render("admin", {
        showRegister,
        cssFile: "adminDashboard.css",
        error: null,
    });
});

// ==============================
// 2. ADMIN REGISTER (With OTP & Pass Check)
// ==============================
router.post("/create", async (req, res) => {
    const { adminName, email, password, otp } = req.body;

    try {
        // A. Fill All Fields Check
        if (!adminName || !email || !password || !otp) {
            return res.render("admin", { 
                showRegister: true, 
                error: "Please fill all fields and enter OTP" 
            });
        }

        // B. OTP Verification Logic
        const storedOtpData = otpStore[email];
        if (!storedOtpData || storedOtpData.otp !== otp) {
            return res.render("admin", { 
                showRegister: true, 
                error: "Invalid or Expired OTP!" 
            });
        }

        if (Date.now() > storedOtpData.expires) {
            delete otpStore[email];
            return res.render("admin", { 
                showRegister: true, 
                error: "OTP Expired! Please send again." 
            });
        }

        // C. Backend Password Validation (Double Security)
        const passRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,}$/;
        if (!passRegex.test(password)) {
            return res.render("admin", { 
                showRegister: true, 
                error: "Password must be 8+ chars with Uppercase, Number, and Special Char." 
            });
        }

        // D. Existing Admin Check
        const existingAdmin = await Admin.findOne({ adminName });
        if (existingAdmin) {
            return res.render("admin", { 
                showRegister: true, 
                error: "Admin Name already taken!" 
            });
        }

        // E. Save Admin & Clear OTP
        await Admin.create({ adminName, email, password });
        delete otpStore[email]; // Clear OTP from memory after success

        return res.render("admin", { 
            showRegister: false, 
            error: "Registration successful! Please login." 
        });

    } catch (err) {
        console.error("Admin Creation Error:", err);
        return res.render("admin", { 
            showRegister: true, 
            error: "Something went wrong during registration." 
        });
    }
});

// ==============================
// 3. ADMIN LOGIN
// ==============================
router.post("/login", async (req, res) => {
    const { adminName, password } = req.body;

    if (!adminName || !password) {
        return res.render("admin", { 
            showRegister: false, 
            error: "Admin Name and Password are required" 
        });
    }

    try {
        const admin = await Admin.findOne({ adminName }).select("+password");
        if (!admin) {
            return res.render("admin", { 
                showRegister: false, 
                error: "Admin not found" 
            });
        }
        
        const isMatch = await admin.comparePassword(password);
        if (!isMatch) {
            return res.render("admin", { 
                showRegister: false, 
                error: "Invalid credentials" 
            });
        }
        
        req.session.admin = admin._id;
        return res.redirect("/admin/dashboard");
    } catch (err) {
        console.error("Admin Login Error:", err);
        return res.render("admin", { 
            showRegister: false, 
            error: "Something went wrong during login" 
        });
    }
});

// ADMIN DASHBOARD
router.get("/dashboard", isAdminLoggedIn, async (req, res) => {
    try {
        const admin = await Admin.findById(req.session.admin);
        if (!admin) {
            return res.redirect("/admin");
        }
        res.render("adminDashboard", {
            adminName: admin.adminName,
            cssFile: "adminDashboard.css",
        });
    } catch (err) {
        console.error("Dashboard Error:", err);
        res.redirect("/admin");
    }
});

module.exports = router;