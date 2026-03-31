import jwt from "jsonwebtoken";

import { config } from "../config.js";
import { AppError } from "../lib/app-error.js";

export const authService = {
  issueToken(user) {
    return jwt.sign(user, config.jwtSecret, { expiresIn: "12h" });
  },
  verifyToken(token) {
    try {
      return jwt.verify(token, config.jwtSecret);
    } catch {
      throw new AppError(401, "Invalid or expired access token");
    }
  },
};
