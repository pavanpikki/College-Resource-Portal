function admin(req, res, next) {
  // req.user is set by the auth middleware
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ msg: 'Access denied. Admin role required.' });
  }
}

module.exports = admin;