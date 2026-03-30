
const isLogin = (req, res, next) => {
  try {
    if (req.session.user) {
      next();
    } else if (req.session.admin) {
      res.redirect("/admin/home");
    }
    else {
      res.redirect("/user/login")
    }
  } catch (error) {
    console.log(error.message);
    return res.redirect('/');
  }
};

const isLogout = (req, res, next) => {
  try {
    if (req.session.user) {
      return res.redirect('/user/home');
    }
    else {

      next();

    }

  } catch (error) {
    console.log(error.message);
    return res.redirect('/');
  }
};

module.exports = {
  isLogin,
  isLogout
}