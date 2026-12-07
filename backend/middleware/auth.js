const jwt = require("jsonwebtoken");

const getJwtSecret = () => process.env.JWT_SECRET || "neurolearn_dev_secret";

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required. Missing Bearer token.",
    });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
    });
  }
  return next();
};

module.exports = {
  verifyToken,
  requireRole,
  getJwtSecret,
};
