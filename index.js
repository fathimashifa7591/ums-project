require("dotenv").config();
const express = require("express");
const app = express();
const userRoute = require("./routes/userRoutes");
const adminRoute = require("./routes/adminRoutes");
const path = require("path");
const connectDb = require("./config/db");
const config = require("./config/config");
const session = require("express-session");
const nocache = require("nocache");


app.use(nocache());

app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 // 1 day
  }
}));

//view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
//static assests
app.use(express.static('public'));


app.use(express.urlencoded({ extended: true }));
app.use(express.json());



//setting routes
app.use("/user", userRoute);
app.use("/admin", adminRoute);

connectDb();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("********");
  console.log("Server is running");
  console.log("****");
});