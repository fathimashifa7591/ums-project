const express = require("express");
const upload = require("../middleware/multer");
const adminController = require("../controllers/adminController");
const router = express.Router();
const auth = require("../middleware/adminAuth")



router.get('/login', auth.isLogout, adminController.loadLogin);
router.post('/login', adminController.verifyLogin);

router.get("/forget", auth.isLogout, adminController.forgetLoad);
router.post("/forget", adminController.forgetVerify);

router.get('/forget-password', auth.isLogout, adminController.forgetPasswordLoad);
router.post('/forget-password', adminController.resetPassword);

router.get("/home", auth.isLogin, adminController.loadDashboard);
router.get("/dashboard", auth.isLogin, adminController.adminDashboard);

router.get("/new-user", auth.isLogin, adminController.newUserLoad);
router.post("/new-user", upload.single('image'), adminController.addUser);


router.get("/edit-user", auth.isLogin, adminController.editUserLoad);
router.post("/edit-user", adminController.updateUsers);

router.get("/delete-user", auth.isLogin, adminController.deleteUser);

router.get("/logout", auth.isLogin, adminController.logout);

module.exports = router