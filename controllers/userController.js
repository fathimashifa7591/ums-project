const User = require("../models/userModel");
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const randomstring = require('randomstring');
const config = require("../config/config");

const securePassword = async (password) => {

  try {

    const passwordHash = await bcrypt.hash(password, 10);
    return passwordHash;

  } catch (error) {

    // console.log(error.message);
    console.error("Password Hashing Error:", error.stack);
    throw new Error("Failure happend");

  }

}

//for sent mail
const sendVerifyMail = async (name, email, user_id) => {
  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      auth: {
        user: config.emailUser,
        pass: config.emailPassword,
      },
      tls: {
        rejectUnauthorized: false,
      }
    });

    const mailoptions = {
      from: config.emailUser,
      to: email,
      subject: 'Email Verification',
      html: `<p>Hi ${name}, please click here to <a href="http://127.0.0.1:3000/user/verify?id=${user_id}">Verify</a> your account.</p>`,
    };

    const info = await transporter.sendMail(mailoptions);
    console.log("Email sent:", info.response);

    return { success: true };

  } catch (error) {
    console.error("Mail Sending Error:", error.stack);
    return { success: false, message: "Mail sending failed", error };
  }
};



const verifyMail = async (req, res) => {
  try {

    const updateInfo = await User.updateOne({ _id: req.query.id }, { $set: { is_verified: 1 } });
    console.log(updateInfo);
    res.render("users/email-verified")

  } catch (error) {

    console.log(error.message);
    return res.render("users/404", { message: "Something went wrong. Please try again later." });
  }
}



const loadRegister = async (req, res) => {
  try {

    res.render('users/registeration');

  } catch (error) {

    // console.log(error.message);

    console.error("Failed to load register page:", error.message);
    return res.render('users/404', { message: "Unable to load registration page" });

  }

}


const insertUser = async (req, res) => {
  try {
    if (req.body.password !== req.body.confrimpassword) {
      return res.render('users/registeration', { message: "Passwords do not match!" });
    }


    const existingEmail = await User.findOne({ email: req.body.email });
    if (existingEmail) {
      return res.render('users/registeration', { message: "Email already exists!" });
    }


    const existingMobile = await User.findOne({ mobile: req.body.mno });
    if (existingMobile) {
      return res.render('users/registeration', { message: "Mobile number already registered!" });
    }


    const spassword = await securePassword(req.body.password);

    const user = new User({
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mno,
      image: req.file.filename,
      password: spassword,
      is_admin: 0,
    });

    const userData = await user.save();

    // if (userData) {
    //   sendVerifyMail(req.body.name, req.body.email, userData._id);
    //   return res.render('registeration', {
    //     message: "Registration successful! Please check your email to verify your account."
    //   });
    // }

    if (userData) {
      try {
        await sendVerifyMail(req.body.name, req.body.email, userData._id);
      } catch (mailError) {
        console.error("Mail Sending Error:", mailError.stack);
        // Optional: show generic message to user, but registration still succeeded
        return res.render('users/registeration', {
          message: "Registration successful, but failed to send verification email. Please contact support."
        });
      }

      return res.render('users/registeration', {
        message: "Registration successful! Please check your email to verify your account."
      });
    }

    return res.render('users/registeration', { message: "Registration failed!" });

  } catch (error) {
    console.log(error.message);
    return res.render('users/registeration', { message: "Something went wrong!" });
  }
};



const verificationLoad = async (req, res) => {
  try {

    res.render('users/verification');

  } catch (error) {
    console.error("Verification Page Load Error:", error.stack);
    return res.status(500).render('users/404', { message: "Something went wrong!" });
  }
};


const sentVerificationLink = async (req, res) => {
  try {

    const email = req.body.email;
    const userData = await User.findOne({ email: email });
    if (userData) {

      const result = await sendVerifyMail(userData.name, userData.email, userData._id);
      if (!result.success) {
        return res.render('users/verification', {
          message: "Failed to send verification email. Please try again later."
        });
      }
      res.render("users/verification", { message: "Reset verification mail sent your mail Id,Please check!!!" })

    } else {
      res.render('users/verification', { message: "This Email does not exist" });
    }

  } catch (error) {
    console.error("Send Verification Link Error:", error.stack);
    return res.status(500).render('users/verification', { message: "Something went wrong!" });
  }
};



const forgetLoad = async (req, res) => {
  try {

    res.render('users/forget');

  } catch (error) {
    console.log(error.message);
    return res.render('users/404', {
      message: "Unable to load forget  page. Please try again ."
    });
  }
}

const forgetVerify = async (req, res) => {
  try {

    const email = req.body.email;
    const userData = await User.findOne({ email: email });
    if (userData) {


      if (userData.is_verified === 0) {

        res.render('users/forget', { message: 'User Email is incorrect' });

      } else {

        const randomString = randomstring.generate();
        const updatedData = await User.updateOne({ email: email }, { $set: { token: randomString } });
        const result = await sendResetPasswordMail(userData.name, userData.email, randomString);
        if (!result.success) {
          return res.render('users/forget', {
            message: "Failed to send reset email. Please try again later."
          });
        }
        res.render('users/forget', { message: 'Please Check your mail to reset your password.' });
      }

    } else {
      res.render('users/forget', { message: 'User Email is incorrect' });
    }

  } catch (error) {
    console.error("Forgot Verify Error:", error.stack);
    return res.status(500).render('users/forget', { message: "Something went wrong!" });
  }
}


const forgetPasswordLoad = async (req, res) => {
  try {

    const token = req.query.token;
    const tokenData = await User.findOne({ token: token });
    if (tokenData) {

      res.render('users/forget-password', { user_id: tokenData._id })

    } else {

      res.render('users/404', { message: "Token is Invalid" })

    }

  } catch (error) {
    console.error("Forget Password Load Error:", error.stack);
    return res.redirect("/user/forget");
  }
}

const resetPassword = async (req, res) => {
  try {

    const password = req.body.password;
    const confrimpassword = req.body.confrimpassword;
    const user_id = req.body.user_id;
    if (password === confrimpassword) {
      const secure_password = await securePassword(password);
      const updatedData = await User.findByIdAndUpdate({ _id: user_id }, { $set: { password: secure_password, token: '' } });

      res.render("users/login", { message: "Reset succesful" });
    }
    else {
      res.render("users/forget-password", { message: "password and confrim mismatch" })
    }

  } catch (error) {
    console.error("Reset Password Error:", error.stack);
    res.redirect("/user/forget");
  }
}

const loginLoad = async (req, res) => {
  try {

    res.render('users/login');

  } catch (error) {

    console.log(error.message);

    return res.render('users/404', {
      message: "Unable to load login page. Please try again later."
    });

  }
};

const verifyLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const userData = await User.findOne({ email });

    if (!userData)
      return res.render('users/login', { message: "Invalid email or password" });

    const passwordMatch = await bcrypt.compare(password, userData.password);
    if (!passwordMatch)
      return res.render('users/login', { message: "Invalid email or password" });

    if (userData.is_verified === 0)
      return res.render('users/login', { message: "Please verify your email" });

    if (userData.is_admin === 1)
      return res.render('users/login', { message: "Please login through admin portal" });

    req.session.user = true;
    req.session.user_id = userData._id;

    return res.redirect('/user/home');

  } catch (error) {
    console.log(error.message);
    return res.render('users/login', { message: "Something went wrong" });
  }
};

const loadHome = async (req, res) => {
  try {
    const userData = await User.findById({ _id: req.session.user_id });
    res.render("users/home", { user: userData });
  } catch (error) {
    console.log(error.message);
    res.render("users/404", { message: "Unable to load home page" });
  }
};


const editLoad = async (req, res) => {
  try {
    const userData = await User.findById(req.session.user_id);
    res.render("users/edit", { user: userData });
  } catch (error) {
    console.log(error.message);
    res.redirect("/user/home");
  }
};

const updateProfile = async (req, res) => {
  try {



    if (req.file) {

      const userData = await User.findByIdAndUpdate({ _id: req.body.user_id }, { $set: { name: req.body.name, email: req.body.email, mobile: req.body.mno, image: req.file.filename } })

    } else {
      const userData = await User.findByIdAndUpdate({ _id: req.body.user_id }, { $set: { name: req.body.name, email: req.body.email, mobile: req.body.mno } })
    }
    res.redirect("/user/home");
  } catch (error) {
    console.log(error.message);
    return res.render("users/404", {
      message: "Error updating profile"
    });
  }
}


const logout = (req, res) => {
  req.session.user = null;
  req.session.user_id = null;
  res.redirect("/user/login");
};

const sendResetPasswordMail = async (name, email, token) => {
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      requireTLS: true,
      auth: {
        user: config.emailUser,
        pass: config.emailPassword,
      },
    });

    const mailOptions = {
      from: config.emailUser,
      to: email,
      subject: "Reset Your Password",
      html: `
        <p>Hi ${name},</p>
        <p>Please click the link below to reset your password:</p>
        <a href="http://127.0.0.1:3000/user/forget-password?token=${token}">Reset Password</a>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Reset Email Sent:", info.response);

    return { success: true };
  } catch (error) {
    console.error("Mail Sending Error:", error.stack);
    return { success: false, message: "Failed to send reset email", error };
  }
};

module.exports = {
  loadRegister,
  insertUser,
  verifyMail,
  verificationLoad,
  sentVerificationLink,
  loginLoad,
  verifyLogin,
  loadHome,
  logout,
  editLoad,
  updateProfile,
  forgetLoad,
  forgetVerify,
  forgetPasswordLoad,
  resetPassword
};