require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const ejsMate = require('ejs-mate');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// ==============================
// SECURITY & UTILITY MIDDLEWARE
// ==============================
app.use(helmet({ contentSecurityPolicy: false })); // Allow camera access without breaking face-api
app.use(cors({ origin: '*', credentials: true }));
app.use(morgan('dev'));

// ==============================
// VIEW ENGINE CONFIGURATION
// ==============================
app.engine('ejs', ejsMate);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==============================
// MONGODB CONNECTION
// ==============================
const dbUrl = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/attendanceDB";
mongoose.connect(dbUrl)
  .then(() => console.log("MongoDB Connected ✅"))
  .catch(err => console.log("MongoDB Error ❌", err));

// ==============================
// STATIC & PARSER MIDDLEWARE
// ==============================
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, "public")));

// ==============================
// SESSION MANAGEMENT (STORED IN MONGODB)
// ==============================
const store = MongoStore.create({
    mongoUrl: dbUrl,
    secret: process.env.SESSION_SECRET || "supersecretkey",
    touchAfter: 24 * 60 * 60 // Time period in seconds
});

store.on("error", (e) => {
    console.log("SESSION STORE ERROR", e);
});

app.use(
  session({
    store,
    secret: process.env.SESSION_SECRET || "supersecretkey",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        // secure: true, // Uncomment in production if using HTTPS
        expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
        maxAge: 1000 * 60 * 60 * 24 * 7
    }
  })
);

// ==============================
// GLOBAL VARIABLES MIDDLEWARE
// ==============================
// ==============================
// GLOBAL VARIABLES MIDDLEWARE
// ==============================
app.use((req, res, next) => {
    res.locals.cssFile = "homePage.css"; 
    
    // Sirf tab error set karein jab session mein maujood ho
    res.locals.error = req.session.error || null;
    if (req.session.error) delete req.session.error; // Ek baar show hone ke baad error hata dein
    
    res.locals.showRegister = false;
    res.locals.user = req.session.user || null; 
    next();
});

// ==============================
// ROUTES IMPORT 
// ==============================
const adminRoutes = require("./routes/admin");
const employeeRoutes = require("./routes/employeeLogin"); 
const addEmployeeRoutes = require("./routes/AddEmployees"); 
const viewEmployeesRoutes = require("./routes/viewEmployees"); 
const matchFaceRoutes = require("./routes/matchFace"); 

// ==============================
// ROUTES USE
// ==============================

app.get("/", (req, res) => {
  res.render("index", { cssFile: "homePage.css" });
});

app.use("/admin", adminRoutes);
app.use("/admin/employees", addEmployeeRoutes); 
app.use("/admin/view-employees", viewEmployeesRoutes); 
app.use("/employee", employeeRoutes); 
app.use("/employee", matchFaceRoutes);

app.get("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.redirect("/");
    });
});

// ==============================
// ERROR HANDLING MIDDLEWARE
// ==============================
app.use((req, res, next) => {
    res.status(404).render('error', { message: 'Page not found' });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { 
        message: 'Something went wrong on the server!',
        cssFile: 'homePage.css'
    });
});


// ==============================
// SERVER START
// ==============================
const PORT = process.env.PORT || 5050;
app.listen(PORT, () => {
  console.log(`[Enterprise Server] running on http://localhost:${PORT} 🚀`);
});