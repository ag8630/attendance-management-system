const express = require("express");
const router = express.Router();
const Employee = require("../models/employeeModel");

// GET: View all employees sorted by name
router.get("/", async (req, res) => {
    try {
        // Fetch and sort employees A-Z by name
        const employees = await Employee.find({}).sort({ name: 1 }).select("+password");
        
        res.render("viewEmployees", {
            cssFile: "viewEmployees.css",
            title: "View Employees | Management System",
            employees
        });
    } catch (err) {
        console.error("Error fetching employees:", err);
        res.status(500).send("Error fetching employees");
    }
});

// POST: Delete an employee by ID
router.post("/delete/:id", async (req, res) => {
    try {
        await Employee.findByIdAndDelete(req.params.id);
        res.redirect("/admin/view-employees");
    } catch (err) {
        console.error("Delete failed:", err);
        res.status(500).send("Delete failed");
    }
});

// POST: Update employee details and credentials
router.post("/update/:id", async (req, res) => {
    try {
        const { name, email, role, department, designation, password } = req.body;

        // Fetch employee and explicitly select the password field to allow modification
        const employee = await Employee.findById(req.params.id).select("+password");

        if (!employee) {
            return res.status(404).send("Employee not found");
        }

        // Update basic details
        employee.name = name || employee.name;
        employee.email = email || employee.email;
        employee.role = role || employee.role;
        employee.department = department || employee.department;
        employee.designation = designation || employee.designation;

        // Handle password update securely if provided
        if (password && password.trim() !== "") {
            employee.password = password; 
        }

        // Save will trigger the pre('save') hook for hashing the password if modified
        await employee.save();
        res.redirect("/admin/view-employees");
    } catch (err) {
        console.error("Update failed:", err);
        res.status(500).send("Update failed");
    }
});

module.exports = router;