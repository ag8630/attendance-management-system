const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const imageSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    path: { type: String, required: true },
    descriptor: {
      type: [Number], // 128-dim array from face-api.js
      required: [true, "Face descriptor is required"],
      validate: [
        (val) => val.length === 128,
        "Descriptor must be exactly 128 dimensions",
      ],
    },
    savedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const employeeSchema = new mongoose.Schema(
  {
    Employee_Id: { 
      type: String, 
      required: [true, "Employee ID is required"], 
      unique: true, 
      trim: true,
      index: true
    },
    empUserId: { 
      type: String, 
      required: [true, "User ID is required"], 
      unique: true, 
      trim: true,
      lowercase: true,
      index: true
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email address",
      ],
    },
    password: { 
      type: String, 
      required: [true, "Password is required"], 
      minlength: [6, "Password must be at least 6 characters long"], 
      select: false // Query mein password by default hide rahega
    },
    Name: { 
      type: String, 
      required: [true, "Employee name is required"], 
      trim: true 
    },
    gender: { 
      type: String, 
      enum: ["Male", "Female", "Other"], 
      required: true 
    },
    age: { 
      type: Number, 
      min: [18, "Age must be at least 18"], 
      max: [80, "Age cannot exceed 80"], 
      required: true 
    },
    role: { 
      type: String, 
      enum: ["employee", "supervisor", "hr"], 
      default: "employee" 
    },
    isFirstLogin: { 
      type: Boolean, 
      default: true 
    },
    image: { 
      type: imageSchema, 
      default: null 
    },
    
    // 🔥 Sabse Zaruri: Attendance Record
    attendance: [
      {
        date: { type: String, required: true }, // Format: "YYYY-MM-DD"
        time: { type: String, required: true }, // Format: "HH:mm AM/PM"
        status: { 
          type: String, 
          enum: ["Present", "Absent", "Late", "Half-Day"], 
          default: "Present" 
        },
        location: {
          latitude: Number,
          longitude: Number
        }
      }
    ]
  },
  { timestamps: true }
);

// 🔐 Password Hashing
employeeSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// 🔑 Password Compare Method
employeeSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("Employee", employeeSchema);