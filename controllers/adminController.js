const bcrypt = require('bcrypt');
const User = require("../models/userModel");
const randomstring = require('randomstring');
const config = require("../config/config")
const nodemailer = require('nodemailer');

const securePassword = async (password) => {

  try {

    const passwordHash = await bcrypt.hash(password, 10);
    return passwordHash;

  } catch (error) {

    // console.log(error.message);
    console.error("Password Hashing Error:", error.stack);
    throw new Error("Failure happened");

  }

}


const sendResetPasswordMail = async (name, email, token) => {
  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      auth: {
        user: config.emailUser,
        pass: config.emailPassword
      }
    });

    const mailoptions = {
      from: config.emailUser,
      to: email,
      subject: 'Reset Password',
      html: `<p>Hi ${name}, click here to 
             <a href="http://127.0.0.1:3000/admin/forget-password?token=${token}">
             reset</a> your password.</p>`
    };

    const info = await transporter.sendMail(mailoptions);
    console.log("Email sent:", info.response);

    return { success: true }; // 
  } catch (error) {
    console.error("Mail Sending Error:", error.stack);
    return { success: false, message: "Failed to send reset password email", error };
  }
}

const addUserMail = async (name, email, password, user_id) => {
  try {

    const transporter = nodemailer.createTransport({

      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      auth: {
        user: config.emailUser,
        pass: config.emailPassword
      }

    });

    const mailoptions = {
      from: config.emailUser,
      to: email,
      subject: 'Admin add you and Verify your mail',
      html: '<p>Hii ' + name + ', please check here to <a href="http://127.0.0.1:3000/user/verify?id=' + user_id + '"> Verify </a> your mail.</p><br> <br> <b>Email:-</b> ' + email + '<br><b>Password:-<b> ' + password + ''
    }

    transporter.sendMail(mailoptions, function (error, info) {
      if (error) {
        console.log(error);
      }
      else {
        console.log("Email has been sent:- ", info.response);
      }
    })

  } catch (error) {
    console.log(error.message);
  }
}

const loadLogin = async (req, res) => {

  try {
    res.render("admin/login");
  } catch (error) {

    console.log(error.message);
    res.render("admin/404", { message: "Failed to load login page.Try again!" })
  }
}

const verifyLogin = async (req, res) => {
  try {

    const email = req.body.email;
    const password = req.body.password;

    const userData = await User.findOne({ email: email });
    if (userData) {

      const passwordMatch = await bcrypt.compare(password, userData.password);
      if (passwordMatch) {

        if (userData.is_admin === 0) {
          res.render('admin/login', { message: "Email and Password is incorrect" });
        } else {
          // req.session.user_id = userData._id;
          // req.session.is_admin = userData.is_admin;//change
          req.session.admin_id = userData._id;
          req.session.admin = true;
          res.redirect("/admin/home");
        }
      } else {
        res.render('admin/login', { message: "Email and Password is incorrect" });
      }
    } else {
      res.render('admin/login', { message: "Email and Password is incorrect" });
    }
  } catch (error) {
    console.log(error.message);
    res.render("admin/login", { message: "Failed to load." })
  }
}

const loadDashboard = async (req, res) => {
  try {
    const admin = await User.findById(req.session.admin_id);
    if (!admin || !admin.is_admin) {
      return res.redirect("/admin/login");
    }

    res.render("admin/home", { admin }); // Correct admin home view
  } catch (error) {
    console.log(error.message);
    res.render("admin/login", { message: "Failed to load admin home" });
  }
};

const adminDashboard = async (req, res) => {
  try {
    const usersData = await User.find({ is_admin: 0 });
    res.render('admin/dashboard', { users: usersData });
  } catch (error) {
    console.log(error.message);
    res.render('admin/dashboard', { users: [], message: "Dashboard failed" });
  }
};

const forgetLoad = async (req, res) => {
  try {

    res.render('admin/forget');

  } catch (error) {
    console.log(error.message);
    res.render("admin/login", { message: "failed to load" });
  }
}


const forgetVerify = async (req, res) => {
  try {

    const email = req.body.email;
    const userData = await User.findOne({ email: email });

    if (userData) {
      if (userData.is_admin === 0) {
        res.render('admin/forget', { message: "Email is Incorrect" });
      } else {
        const randomString = randomstring.generate();
        const updatedData = await User.updateOne({ email }, { $set: { token: randomString } });
        const result = await sendResetPasswordMail(userData.name, userData.email, randomString);
        if (!result.success) {
          return res.render('admin/forget', {
            message: "Failed to send reset email. Please try again later."
          });
        }
        res.render('admin/forget', { message: "Please Check Your Mail!!" });
      }
    }
    else {
      res.render('admin/forget', { message: "Email is Incorrect" });
    }

  } catch (error) {
    console.log(error.message);
    res.render("admin/forget", { message: "Mail not sent.Try again" })
  }
}

const forgetPasswordLoad = async (req, res) => {
  try {
    const token = req.query.token;
    const tokenData = await User.findOne({ token: token });
    if (tokenData) {

      res.render('admin/forget-password', { user_id: tokenData._id });

    } else {

      res.render('admin/404', { message: "Invalid Link" })
    }
  } catch (error) {
    console.log(error.message);
    res.render("admin/forget", { message: "Failed to load reset password page." })
  }
}

const resetPassword = async (req, res) => {
  try {
    const password = req.body.password;
    const confrimpassword = req.body.confrimpassword;
    const user_id = req.body.user_id;

    // const securePass = await securePassword(password);
    // const updatedData = await User.findByIdAndUpdate({ _id: user_id }, { $set: { password: securePass, token: '' } });

    // res.redirect('/admin/');

    if (password === confrimpassword) {
      const securePass = await securePassword(password);
      const updatedData = await User.findByIdAndUpdate({ _id: user_id }, { $set: { password: securePass, token: '' } });

      // res.render("login", { message: "Reset succesful" });
      res.redirect("/admin/login")
    }
    else {
      res.render("admin/forget-password", { message: "password and confrim mismatch" });
    }

  } catch (error) {
    console.log(error.message);
    res.render("admin/forget-password", { message: "Try once more" });
  }
}

const newUserLoad = async (req, res) => {
  try {


    res.render('admin/new-user');


  } catch (error) {
    console.log(error.message);
    const users = await User.find({ is_admin: 0 }); // fetch users for dashboard

    res.render("admin/dashboard", {
      message: "Fail to load New User",
      users: users
    });
  }
}

const addUser = async (req, res) => {
  try {

    const existingEmail = await User.findOne({ email: req.body.email });
    if (existingEmail) {
      return res.render('admin/new-user', { message: "Email already exists!" });
    }

    const existingMobile = await User.findOne({ mobile: req.body.mno });
    if (existingMobile) {
      return res.render('admin/new-user', { message: "Mobile number already registered!" });
    }

    const name = req.body.name;
    const email = req.body.email;
    const mno = req.body.mno;
    const image = req.file.filename;
    const password = randomstring.generate(8);

    const spassword = await securePassword(password);

    const user = new User({
      name: name,
      email: email,
      mobile: mno,
      image: image,
      password: spassword,
      is_admin: 0
    });


    const userData = await user.save();

    if (userData) {
      addUserMail(name, email, password, userData._id);
      res.redirect("/admin/dashboard");
    } else {
      res.render('admin/new-user', { message: "Something wrong." });
    }

  } catch (error) {
    console.log(error.message);
    return res.render('admin/new-user', { message: "Failed to add try again" });
  }

}

//edit user functionality

const editUserLoad = async (req, res) => {
  try {
    const id = req.query.id;
    const userData = await User.findById({ _id: id });
    if (userData) {
      res.render('admin/edit-user', { user: userData })
    } else {
      res.redirect("/admin/dashboard")
    }
    // res.render('edit-user');

  } catch (error) {
    console.log(error.message);
    const users = await User.find({ is_admin: 0 });
    return res.render("admin/dashboard", {
      users,
      message: "Fail to load Edit page"
    });
  }
}

const updateUsers = async (req, res) => {
  try {

    const userData = await User.findByIdAndUpdate({ _id: req.body.user_id }, { $set: { name: req.body.name, email: req.body.email, mobile: req.body.mno, is_verified: req.body.verify } });
    const users = await User.find({ is_admin: 0 });
    res.render("admin/dashboard", { message: "User Edited", users: users })
  } catch (error) {
    console.log(error.message);
    // const id = req.body.user_id;
    // const userData = await User.findById(id);

    res.render("admin/edit-user", {
      message: "Failed to update"
    });
    // return res.redirect("/admin/dashboard?error=update_failed");
  }
}

const deleteUser = async (req, res) => {
  try {
    const id = req.query.id;
    await User.deleteOne({ _id: id });
    return res.redirect("/admin/dashboard");
  } catch (error) {
    console.log(error.message);
    const users = await User.find({ is_admin: 0 });
    res.render("admin/dashboard", {
      users,
      message: "Failed to delete user"
    });
  }
};

const logout = async (req, res) => {
  req.session.admin_id = null;
  req.session.admin = null;
  res.redirect("/admin/login");
}

module.exports = {
  loadLogin,
  verifyLogin,
  loadDashboard,
  forgetLoad,
  forgetVerify,
  forgetPasswordLoad,
  resetPassword,
  adminDashboard,
  newUserLoad,
  addUser,
  editUserLoad,
  updateUsers,
  deleteUser,
  logout
}