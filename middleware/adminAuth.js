const isLogin = (req, res, next) => {
  if (req.session.admin) {
    next();
  }
  else if (req.session.user) {
    res.redirect("/user/home");
  }
  else {
    res.redirect("/admin/login");
  }
}

const isLogout = (req, res, next) => {
  if (req.session.admin) {
    return res.redirect('/admin/home');
  }
  else {
    next();
  }
}

module.exports = {
  isLogin,
  isLogout
}