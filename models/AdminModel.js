const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const adminSchema = new mongoose.Schema(
  {
    adminName: {
      type: String,
      required: [true, "Admin name is required"],
      unique: true,
      trim: true,
      index: true, // For faster lookups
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
      select: false, // Normal queries mein password hide rahega
    },
    
    // 🔥 Geofencing & Time Settings
    officeLat: { 
      type: Number, 
      default: 27.1751 // Default location (Agra, UP)
    }, 
    officeLng: { 
      type: Number, 
      default: 78.0421 
    },
    radius: { 
      type: Number, 
      default: 50 // Meters mein
    }, 
    startTime: { 
      type: String, 
      default: "09:00" // 24hr format (HH:mm)
    }, 
    endTime: { 
      type: String, 
      default: "18:00" 
    }
  },
  { timestamps: true }
);

// 🔐 Password Hashing (Save hone se pehle)
adminSchema.pre("save", async function (next) {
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
adminSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("Admin", adminSchema);