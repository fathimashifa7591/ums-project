const express = require("express");
const upload = require("../middleware/multer");
const router = express.Router();
const userController = require("../controllers/userController");
const auth = require("../middleware/auth")

router.get("/login", auth.isLogout, userController.loginLoad);
router.post('/login', userController.verifyLogin);

router.get("/register", auth.isLogout, userController.loadRegister);
router.post('/register', upload.single('image'), userController.insertUser);

router.get('/verify', userController.verifyMail);

router.get('/home', auth.isLogin, userController.loadHome); //change user

router.get('/forget', auth.isLogout, userController.forgetLoad);
router.post('/forget', userController.forgetVerify)

router.get("/forget-password", auth.isLogout, userController.forgetPasswordLoad);
router.post("/forget-password", userController.resetPassword);

router.get("/verification", auth.isLogout, userController.verificationLoad);
router.post("/verification", userController.sentVerificationLink);

router.get("/edit", auth.isLogin, userController.editLoad);//change
router.post("/edit", upload.single('image'), userController.updateProfile)

router.get("/logout", auth.isLogin, userController.logout);

module.exports = router