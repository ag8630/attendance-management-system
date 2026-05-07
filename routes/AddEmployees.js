const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const Employee = require("../models/employeeModel");

// GET Route: Render the employee registration form
router.get("/add", (req, res) => {
    const { saved, error } = req.query;
    res.render("AddEmployees", {
        cssFile: "AddEmployees.css",
        message: saved ? "Employee saved successfully!" : null,
        error: error || null,
        employee: {}
    });
});

// POST Route: Validate, parse, and save the employee data
router.post("/add", async (req, res) => {
    try {
        const { 
            Employee_Id, 
            email, 
            password, 
            Name, 
            role, 
            gender,
            age,
            capturedImage, 
            faceDescriptor 
        } = req.body;

        // 1. Validation Check: Check all required fields (including email, gender, age)
        if (!Employee_Id || !email || !password || !Name || !gender || !age || !faceDescriptor) {
            return res.redirect("/admin/employees/add?error=" + encodeURIComponent("Mandatory fields (Employee ID, Email, Password, Name, Gender, Age, and Face Data) are required!"));
        }

        // 2. Parse Face Descriptor
        let parsedDescriptor = [];
        try {
            parsedDescriptor = JSON.parse(faceDescriptor);
        } catch (e) {
            return res.redirect("/admin/employees/add?error=" + encodeURIComponent("Invalid face descriptor data format."));
        }

        if (parsedDescriptor.length !== 128) {
            return res.redirect("/admin/employees/add?error=" + encodeURIComponent("Descriptor must be exactly 128 dimensions"));
        }

        // 3. Image File Handling
        let fileName = null;
        if (capturedImage && capturedImage.startsWith("data:image")) {
            const base64Data = capturedImage.split(",")[1];
            const imgBuffer = Buffer.from(base64Data, "base64");
            const imgDir = path.join(__dirname, "..", "public", "ImageDatabase");
            
            if (!fs.existsSync(imgDir)) {
                fs.mkdirSync(imgDir, { recursive: true });
            }

            fileName = `${Date.now()}-${email.split('@')[0]}.jpg`;
            await fs.promises.writeFile(path.join(imgDir, fileName), imgBuffer);
        } else {
            return res.redirect("/admin/employees/add?error=" + encodeURIComponent("Captured Image is required."));
        }

        // 4. Align with Employee Schema
        const employeeData = {
            Employee_Id,
            empUserId: email.toLowerCase(),
            email: email.toLowerCase(),
            password,
            Name,
            gender,
            age,
            role: role ? role.toLowerCase() : "employee",
            image: {
                filename: fileName,
                path: `/ImageDatabase/${fileName}`,
                descriptor: parsedDescriptor
            }
        };

        // 5. Database Insertion
        console.log("💾 Saving Employee to DB...");
        const result = await Employee.create(employeeData);
        console.log("✅ Employee Registered in MongoDB:", result.email);
        
        return res.redirect("/admin/employees/add?saved=1");

    } catch (err) {
        console.error("❌ DB ERROR:", err.message);
        let errorMsg = err.message;
        
        if (err.code === 11000) {
            errorMsg = "Email, Employee ID, or User ID already exists in the system!";
        }
        return res.redirect("/admin/employees/add?error=" + encodeURIComponent(errorMsg));
    }
});

module.exports = router;