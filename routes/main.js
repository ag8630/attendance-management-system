const express = require("express");
const router = express.Router();

// ==============================
// CORE APPLICATION ROUTES
// ==============================

/**
 * GET /
 * Renders the Home page of the application
 */
router.get("/", (req, res) => {
    res.render("index", { 
        cssFile: "homePage.css",
        title: "Home | Attendance Management System"
    });
});

/**
 * GET /attendance
 * Renders the main attendance marker view
 */
router.get("/attendance", (req, res) => {
    res.render("attendance", { 
        cssFile: "attendance.css",
        title: "Mark Attendance | Attendance System"
    });
});

module.exports = router;