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

import { logError } from "../middleware/logger.middleware.js";

const wholesalerSelect = {
  id: true,
  business_name: true,
  email: true,
  phone: true,
  address: true,
  gst_number: true,
  last_login_at: true,
  created_at: true,
  updated_at: true,
};

// access token in the body, refresh token in an httpOnly cookie
const startSession = async (res, userId, rememberMe = false) => {
  const refresh = await issueRefreshToken(userId, rememberMe);

  setRefreshCookie(res, refresh.token, refresh.record);

  return generateAccessToken(userId);
};


export const register = async (req, res) => {
  try {

    const {
      business_name,
      email,
      phone,
      gst_number,
      address,
      password,
    } = req.body;

    const existingEmail = await prisma.wholesaler.findUnique({
      where: { email },
    });

    if (existingEmail) {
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

    const wholesaler = await prisma.wholesaler.create({
      data: {
        business_name,
        email,
        phone,
        gst_number,
        address,
        hashed_password: hashedPassword,
      },
      select: wholesalerSelect,
    });

    const token = await startSession(res, wholesaler.id);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: wholesaler,
    });

  } catch (error) {

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Email or GSTIN already registered",
      });
    }

    logError("Registration error", error);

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

    const wholesaler = await prisma.wholesaler.findUnique({
      where: { email },
    });

    if (!wholesaler) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await comparePassword(
      password,
      wholesaler.hashed_password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // run together, each query is a round trip
    const [, token] = await Promise.all([
      prisma.wholesaler.update({
        where: {
          id: wholesaler.id,
        },
        data: {
          last_login_at: new Date(),
        },
      }),
      startSession(res, wholesaler.id, remember_me),
    ]);

    const { hashed_password, ...safeWholesaler } = wholesaler;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: safeWholesaler,
    });

  } catch (error) {

    logError("Login error", error);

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

    const wholesaler = await prisma.wholesaler.findUnique({
      where: {
        id: req.user.userId,
      },

      select: wholesalerSelect,
    });

    if (!wholesaler) {
      return res.status(404).json({
        success: false,
        message: "Business account not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: wholesaler,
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

// rotation: each refresh token works only once
export const refresh = async (req, res) => {
  try {

    // user comes with the token, saves a round trip
    const result = await rotateRefreshToken(
      req.cookies?.[REFRESH_COOKIE],
      wholesalerSelect
    );

    if (result.status === "reused") {
      console.warn(
        `Refresh token reuse detected for user ${result.userId}. Session revoked.`
      );
    }

    const user =
      result.status === "rotated" || result.status === "concurrent"
        ? result.user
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

    logError("Refresh error", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// ===============================
// LOGOUT
// ===============================

export const logout = async (req, res) => {
  try {

    await revokeRefreshToken(req.cookies?.[REFRESH_COOKIE]);

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });

  } catch (error) {

    logError("Logout error", error);

    clearRefreshCookie(res);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};