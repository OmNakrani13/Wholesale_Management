// ========================================
// Helpers for Reports, Dashboard and Planning
// ========================================

export const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

export const handleError = (res, error, label, fallback) => {
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
    });
  }

  console.error(`${label}:`, error);

  return res.status(500).json({
    success: false,
    message: fallback,
  });
};

export const getId = (value, label) => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
    throw createError(400, `Invalid ${label} ID`);
  }

  return id;
};

// from / to come from the browser as date-times: the start of the first day
// and the end of the last day, in the user's own time zone.
export const getDateRange = (query) => {
  const range = {};

  for (const [key, operator] of [["from", "gte"], ["to", "lte"]]) {
    if (query[key] === undefined || query[key] === "") continue;

    const date = new Date(String(query[key]));

    if (Number.isNaN(date.getTime())) {
      throw createError(400, `Invalid ${key} date`);
    }

    range[operator] = date;
  }

  if (range.gte && range.lte && range.gte > range.lte) {
    throw createError(400, "From date cannot be after To date");
  }

  return range;
};

// The browser's time zone offset in minutes (Date#getTimezoneOffset: -330 for India).
export const getTimezoneOffset = (value) => {
  const offset = Number(value ?? 0);

  if (!Number.isInteger(offset) || Math.abs(offset) > 840) {
    throw createError(400, "Invalid time zone");
  }

  return offset;
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const formatStatus = (status) => String(status).replace("_", " ");
