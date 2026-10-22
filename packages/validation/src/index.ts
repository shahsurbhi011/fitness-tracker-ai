/**
 * Shared validation surface.
 *
 * Re-exports a single Zod instance so client and server share one validation
 * library and version (00_Project_Constitution.md — "Shared validation";
 * 06_API_Architecture.md §7). Feature schemas are added in later packets.
 */
export { z } from 'zod';
