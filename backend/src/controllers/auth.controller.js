import prisma from "../config/prisma.js";

import {
  hashPassword,
  comparePassword,
} from "../utils/bcrypt.js";

import { generateAccessToken } from "../utils/jwt.js";

import {
  REFRESH_COOKIE,
  setRefreshCookie,
  clearRefreshCookie,
} from "../utils/cookies.js";

import {
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
} from "../services/refreshToken.service.js";

const userSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  address: true,
  last_login_at: true,
  wholesalers: true,
};

// Access token in the response body, refresh token in an httpOnly cookie.
const startSession = async (res, userId, rememberMe = false) => {
  const refresh = await issueRefreshToken(userId, rememberMe);

  setRefreshCookie(res, refresh.token, refresh.record);

  return generateAccessToken(userId);
};


export const register = async (req, res) => {
  try {

    const {
      business_name,
      name,
      email,
      phone,
      gst_number,
      address,
      password,
    } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const existingWholesaler =
      await prisma.wholesaler.findUnique({
        where: { gst_number },
      });

    if (existingWholesaler) {
      return res.status(409).json({
        success: false,
        message: "GSTIN already registered",
      });
    }

    const hashedPassword = await hashPassword(password);

    // Create user and wholesaler together
    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        address,
        hashed_password: hashedPassword,

        wholesalers: {
          create: {
            business_name,
            email,
            phone,
            gst_number,
            address,
          },
        },
      },

      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        wholesalers: true,
      },
    });

    const token = await startSession(res, user.id);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user,
    });

  } catch (error) {

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Email or GSTIN already registered",
      });
    }

    console.error("Registration error:", error.code || error.name);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// ===============================
// LOGIN USER
// ===============================

export const login = async (req, res) => {
  try {

    const { email, password, remember_me } = req.body;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },

      include: {
        wholesalers: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Verify password
    const isPasswordValid = await comparePassword(
      password,
      user.hashed_password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Update last login time
    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        last_login_at: new Date(),
      },
    });

    const token = await startSession(res, user.id, remember_me);

    // Remove hashed password from response
    const { hashed_password, ...safeUser } = user;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: safeUser,
    });

  } catch (error) {

    console.error("Login error:", error.code || error.name);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// ===============================
// GET CURRENT USER
// ===============================

export const getMe = async (req, res) => {
  try {

    const user = await prisma.user.findUnique({
      where: {
        id: req.user.userId,
      },

      select: userSelect,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// ===============================
// REFRESH ACCESS TOKEN
// ===============================

// Uses the refresh-token cookie to issue a new access token, and swaps the
// refresh token for a new one (rotation), so each refresh token works only once.
export const refresh = async (req, res) => {
  try {

    const result = await rotateRefreshToken(req.cookies?.[REFRESH_COOKIE]);

    if (result.status === "reused") {
      console.warn(
        `Refresh token reuse detected for user ${result.userId}. Session revoked.`
      );
    }

    const user =
      result.status === "rotated" || result.status === "concurrent"
        ? await prisma.user.findUnique({
            where: { id: result.userId },
            select: userSelect,
          })
        : null;

    if (!user) {
      clearRefreshCookie(res);

      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again",
      });
    }

    setRefreshCookie(res, result.token, result.record);

    return res.status(200).json({
      success: true,
      token: generateAccessToken(user.id),
      user,
    });

  } catch (error) {

    console.error("Refresh error:", error.code || error.name);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// ===============================
// LOGOUT
// ===============================

// Revokes this login's refresh tokens and removes the cookie.
export const logout = async (req, res) => {
  try {

    await revokeRefreshToken(req.cookies?.[REFRESH_COOKIE]);

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });

  } catch (error) {

    console.error("Logout error:", error.code || error.name);

    clearRefreshCookie(res);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};