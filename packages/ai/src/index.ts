/**
 * Shared AI configuration surface.
 *
 * Bootstrap (Packet 001) does NOT implement any AI features. This module only
 * declares the configured provider identifier(s) per ADR-005 (OpenAI is the
 * sole provider during the foundation phase). The provider abstraction layer,
 * prompt registry, and adapters are introduced in a later AI packet.
 */

/** AI providers configured for the project (ADR-005-AI-Provider-Strategy). */
export const AI_PROVIDERS = ['openai'] as const;

/** Identifier of a configured AI provider. */
export type AiProvider = (typeof AI_PROVIDERS)[number];
