const express = require("express");
const router = express.Router();
const Employee = require("../models/employeeModel");

// Euclidean Distance Calculation
function getEuclideanDistance(arr1, arr2) {
    if (!arr1 || !arr2 || arr1.length !== arr2.length) {
        return Infinity;
    }
    return Math.sqrt(arr1.reduce((sum, val, i) => sum + Math.pow(val - arr2[i], 2), 0));
}

// Haversine formula for distance calculation (in meters)
function getDistanceFromLatLonInMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Earth radius in meters
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180);
}

// STEP 1: Camera Page Render Route
router.get("/mark-attendance-camera", async (req, res) => {
    res.render("attendance", { 
        cssFile: "attendance.css"
    }); 
});

// STEP 2: Face Match and Attendance Save Route
router.post("/verify-attendance", async (req, res) => {
    const { Employee_Id, descriptor, lat, lng } = req.body;

    // Validate incoming payload
    if (!Employee_Id || !descriptor) {
        return res.status(400).json({
            success: false,
            message: "Invalid payload: Employee ID or face descriptor missing."
        });
    }

    try {
        // Fetch employee and explicitly select password if hidden in schema
        const employee = await Employee.findOne({ Employee_Id }).select('+password');
        
        if (!employee || !employee.faceDescriptor || employee.faceDescriptor.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: "Employee profile or face data not found. Please register your face first." 
            });
        }

        // Compare descriptors using Euclidean distance
        const dist = getEuclideanDistance(descriptor, employee.faceDescriptor);
        console.log("Calculated Face Distance:", dist);

        // Reject if distance is unreadable or above the facial matching threshold
        if (dist === Infinity || dist > 0.60) {
            return res.status(401).json({ 
                success: false, 
                message: "Face verification failed: Face does not match." 
            });
        }

        // Location Check (GLA University Mathura)
        if (lat && lng) {
            const campusLat = 27.4259; 
            const campusLng = 77.5856; 
            
            const distance = getDistanceFromLatLonInMeters(lat, lng, campusLat, campusLng);
            
            if (distance > 500) { // Restrict to a 500-meter radius
                return res.status(400).json({ 
                    success: false, 
                    message: `Location mismatch! You are too far from the campus (${Math.round(distance)}m).` 
                });
            }
        }

        // Initialize attendance array if it doesn't exist
        if (!employee.attendance) {
            employee.attendance = [];
        }

        const now = new Date();
        const dateStr = now.toLocaleDateString('en-GB'); 
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        // Check if attendance is already marked for today
        const alreadyMarked = employee.attendance.some(a => a.date === dateStr);
        if (alreadyMarked) {
            return res.status(400).json({ 
                success: false, 
                message: "Attendance has already been marked for today!" 
            });
        }

        // Add the record to the employee's embedded array
        employee.attendance.push({ 
            date: dateStr, 
            time: timeStr, 
            status: "Present",
            verifiedAt: now
        });
        await employee.save();

        return res.status(200).json({ 
            success: true, 
            message: `Verification successful! Time: ${timeStr}` 
        });

    } catch (err) {
        console.error("Face Verification Error:", err);
        return res.status(500).json({ 
            success: false, 
            message: "Internal server error during face matching." 
        });
    }
});

module.exports = router;