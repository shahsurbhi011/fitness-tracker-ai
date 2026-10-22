/**
 * Shared application constants.
 *
 * Values defined here are infrastructure-level configuration shared across web
 * and mobile. Feature-specific configuration is introduced in later packets.
 */

/** Human-readable product name. */
export const APP_NAME = 'Fitness Tracker AI';

/** Current API version segment (06_API_Architecture.md §3, §11). */
export const API_VERSION = 'v1';

/** Base path for all application APIs. */
export const API_BASE_PATH = `/api/${API_VERSION}`;

/** Default pagination page size (06_API_Architecture.md §8). */
export const DEFAULT_PAGE_SIZE = 20;

/** Maximum pagination page size (06_API_Architecture.md §8). */
export const MAX_PAGE_SIZE = 100;

// --- Identity & Access Management (Packet 002) ------------------------------

/** Minimum password length (05_Authentication_Architecture.md §7; Packet 002 §9.4-J). */
export const PASSWORD_MIN_LENGTH = 12;

/** Maximum display name length (Packet 002 §9.4-L). */
export const DISPLAY_NAME_MAX_LENGTH = 80;

/** Maximum avatar URL length (Packet 002 §9.4-L). */
export const AVATAR_URL_MAX_LENGTH = 2048;

// --- Fitness Assessment (Packet 003) ----------------------------------------

export * from './assessment';

// --- Workout Engine (Packet 004) --------------------------------------------

export * from './workout';
