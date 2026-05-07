const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt"); // Added to securely compare passwords
const Employee = require("../models/employeeModel");
const Admin = require("../models/AdminModel");

// Geolocation Distance Helper (Haversine Formula)
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; 
}

// GET Employee Login Page
router.get("/login", (req, res) => {
    res.render("employeeLogin", { 
        cssFile: "employeeLogin.css", 
        error: req.session.error || null,
        email: "" // Set initial value so no ReferenceError is thrown
    });
    // Session mein se error hata dein taki reload par show na ho
    if (req.session.error) delete req.session.error;
});

// POST Employee Login
router.post("/login", async (req, res) => {
    // Check all possible fields the user might send (email, Employee_Id, empUserId)
    const identifier = req.body.email || req.body.Employee_Id || req.body.empUserId;
    const { password } = req.body; 

    if (!identifier || !password) {
        return res.status(400).render("employeeLogin", { 
            cssFile: "employeeLogin.css", 
            error: "Email/ID and password are required",
            email: identifier || "" 
        });
    }

    try {
        // Find employee by email, Employee_Id, or empUserId
        const employee = await Employee.findOne({
            $or: [
                { email: identifier.toLowerCase() },
                { Employee_Id: identifier },
                { empUserId: identifier }
            ]
        }).select("+password");
        
        if (!employee) {
            return res.status(401).render("employeeLogin", { 
                cssFile: "employeeLogin.css", 
                error: "Invalid email/ID or password",
                email: identifier
            });
        }
        
        // Password Check: Agar password database mein plain-text hai ya hash hai
        let isMatch = false;
        
        if (employee.password === password) {
            isMatch = true; // Plain-text match
        } else {
            try {
                isMatch = await bcrypt.compare(password, employee.password); // Hashed match
            } catch (e) {
                isMatch = false;
            }
        }
        
        if (!isMatch) {
            return res.status(401).render("employeeLogin", { 
                cssFile: "employeeLogin.css", 
                error: "Invalid email/ID or password",
                email: identifier
            });
        }
        
        // Initialize Session
        req.session.user = { 
            id: employee._id, 
            name: employee.Name || employee.name, // Name capitalize ya lowercase ho toh error na aaye
            email: employee.email || employee.Employee_Id || employee.empUserId,
            role: 'employee' 
        };
        
        // Save session and redirect
        req.session.save((err) => {
            if (err) throw err;
            res.redirect("/employee/dashboard");
        });
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).render("employeeLogin", { 
            cssFile: "employeeLogin.css", 
            error: "Server Error during authentication",
            email: identifier
        });
    }
});

// GET Employee Dashboard
router.get("/dashboard", async (req, res) => {
    if (!req.session.user || req.session.user.role !== 'employee') {
        req.session.error = "Please login first to access the dashboard.";
        return res.redirect("/employee/login");
    }

    try {
        const employee = await Employee.findById(req.session.user.id);
        if (!employee) {
            return res.redirect("/employee/login");
        }
        res.render("employeeDashboard", { 
            cssFile: "employeeDashboard.css", 
            employee 
        });
    } catch (err) {
        console.error("Dashboard Error:", err);
        res.status(500).render("error", { 
            message: "Failed to load dashboard",
            cssFile: "homePage.css" 
        });
    }
});

// LOCATION & TIME VERIFICATION ROUTE
router.post("/verify-location", async (req, res) => {
    try {
        const { lat, lng } = req.body;
        
        // Enterprise Location Validation
        const campusLat = 27.4259; 
        const campusLng = 77.5856; 

        if (lat && lng) {
            const distance = getDistance(lat, lng, campusLat, campusLng);
            
            if (distance > 500) { // Enforce 500m campus boundary
                return res.status(400).json({ 
                    success: false, 
                    msg: `Location verification failed. You are outside the allowed campus range (${Math.round(distance)}m).` 
                });
            }
        } else {
            return res.status(400).json({ 
                success: false, 
                msg: "Location data is missing. Please enable location permissions." 
            });
        }

        res.status(200).json({ success: true, msg: "Location verified successfully." });

    } catch (err) {
        console.error("Verification Error:", err);
        res.status(500).json({ success: false, msg: "Server Error during verification" });
    }
});

module.exports = router;