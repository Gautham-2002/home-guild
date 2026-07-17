import { BadRequestException } from "@nestjs/common";

/**
 * Normalises an Indian phone number to the +91XXXXXXXXXX format.
 * Accepts: 9876543210, 09876543210, 919876543210, +919876543210
 */
export function normaliseIndianPhone(phone: string): string {
  // Strip whitespace, dashes, and parentheses
  let cleaned = phone.replace(/[\s\-\(\)]/g, "");

  if (cleaned.startsWith("+91")) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith("91") && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith("0")) {
    cleaned = cleaned.slice(1);
  }

  if (!/^\d{10}$/.test(cleaned)) {
    throw new BadRequestException(`Invalid Indian phone number: ${phone}`);
  }

  return `+91${cleaned}`;
}

/**
 * Returns a bucketed string key for the current hour.
 * Used as the Redis rate-limit key suffix.
 */
export function getHourBucket(): string {
  const now = new Date();
  return `${now.getFullYear()}${String(now.getMonth()).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}${String(now.getHours()).padStart(2, "0")}`;
}
