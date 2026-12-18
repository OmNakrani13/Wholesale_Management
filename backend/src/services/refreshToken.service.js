import crypto from "node:crypto";

import prisma from "../config/prisma.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// How long a refresh token lives. "Remember me" keeps the user logged in longer.
// Every refresh issues a new token with a fresh lifetime, so active users stay logged in.
const SESSION_DAYS = Number(process.env.REFRESH_TOKEN_DAYS || 1);
const REMEMBER_DAYS = Number(process.env.REFRESH_TOKEN_REMEMBER_DAYS || 30);

// A token replaced less than this long ago can still arrive from a second tab,
// or from a page reloaded before the new cookie arrived. That is a race, not
// theft, so the session is kept.
const REUSE_GRACE_MS = 30 * 1000;

class RotationRace extends Error {}

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const createRefreshToken = async (db, userId, { familyId, rememberMe }) => {
  const token = crypto.randomBytes(48).toString("base64url");

  const record = await db.refreshToken.create({
    data: {
      wholesaler_id: userId,
      token_hash: hashToken(token),
      family_id: familyId,
      remember_me: rememberMe,
      expires_at: new Date(
        Date.now() + (rememberMe ? REMEMBER_DAYS : SESSION_DAYS) * DAY_MS
      ),
    },
  });

  // The raw token is returned once, to be put in the cookie. Only its hash is stored.
  return { token, record };
};

const revokeFamily = (familyId) =>
  prisma.refreshToken.updateMany({
    where: { family_id: familyId, revoked_at: null },
    data: { revoked_at: new Date() },
  });

// True when the token was replaced moments ago and its session is still active.
const isRecentRotation = async (record, now) => {
  if (!record.replaced_by_id || now - record.revoked_at > REUSE_GRACE_MS) {
    return false;
  }

  const active = await prisma.refreshToken.count({
    where: {
      family_id: record.family_id,
      revoked_at: null,
      expires_at: { gt: now },
    },
  });

  return active > 0;
};

// A new token for the same session, for a request that lost the race above.
// The browser may never have received the token that replaced this one (the
// page was reloaded mid-request), so it gets one it can use from now on.
const continueSession = async (record) => ({
  status: "concurrent",
  userId: record.wholesaler_id,
  ...(await createRefreshToken(prisma, record.wholesaler_id, {
    familyId: record.family_id,
    rememberMe: record.remember_me,
  })),
});


// ===============================
// NEW SESSION (login / register)
// ===============================

export const issueRefreshToken = async (userId, rememberMe = false) => {
  // Housekeeping: this user's expired tokens are no longer needed.
  await prisma.refreshToken.deleteMany({
    where: { wholesaler_id: userId, expires_at: { lt: new Date() } },
  });

  return createRefreshToken(prisma, userId, {
    familyId: crypto.randomUUID(),
    rememberMe,
  });
};


// ===============================
// ROTATION (POST /refresh)
// ===============================

// Swaps a refresh token for a new one. Result status:
// - "rotated":    the token was valid; it is now revoked and `token` replaces it.
// - "concurrent": another request replaced it moments ago; the session is valid
//                 and `token` is a new token for it.
// - "reused":     a replaced token came back while its session was still active,
//                 so it may be stolen; the whole session has been revoked.
// - "invalid" / "expired": there is no valid session.
export const rotateRefreshToken = async (token) => {
  if (!token) return { status: "invalid" };

  const current = await prisma.refreshToken.findUnique({
    where: { token_hash: hashToken(token) },
  });

  if (!current) return { status: "invalid" };

  const now = new Date();

  if (current.revoked_at) {
    if (await isRecentRotation(current, now)) return continueSession(current);

    // Logout revokes a whole session, so if this session still has a live
    // token, this one was replaced by a refresh and is being used again.
    const { count } = await revokeFamily(current.family_id);

    return count > 0
      ? { status: "reused", userId: current.wholesaler_id }
      : { status: "invalid" };
  }

  if (current.expires_at <= now) return { status: "expired" };

  try {
    return await prisma.$transaction(async (tx) => {
      // Claim the token first: of two simultaneous requests, only one wins.
      const claimed = await tx.refreshToken.updateMany({
        where: { id: current.id, revoked_at: null },
        data: { revoked_at: now },
      });

      if (claimed.count === 0) throw new RotationRace();

      const next = await createRefreshToken(tx, current.wholesaler_id, {
        familyId: current.family_id,
        rememberMe: current.remember_me,
      });

      await tx.refreshToken.update({
        where: { id: current.id },
        data: { replaced_by_id: next.record.id },
      });

      return { status: "rotated", userId: current.wholesaler_id, ...next };
    });
  } catch (error) {
    if (!(error instanceof RotationRace)) throw error;

    // Lost the race: fine if the winner was a rotation, not a logout.
    const latest = await prisma.refreshToken.findUnique({
      where: { id: current.id },
    });

    return (await isRecentRotation(latest, new Date()))
      ? continueSession(latest)
      : { status: "invalid" };
  }
};


// ===============================
// LOGOUT
// ===============================

// Revokes the session the token belongs to, including any token that replaced it.
export const revokeRefreshToken = async (token) => {
  if (!token) return;

  const record = await prisma.refreshToken.findUnique({
    where: { token_hash: hashToken(token) },
    select: { family_id: true },
  });

  if (record) await revokeFamily(record.family_id);
};
