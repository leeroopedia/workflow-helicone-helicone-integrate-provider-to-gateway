/**
 * Provider Registry
 *
 * Central registry of all LLM provider instances. Each provider is a singleton
 * since providers are stateless — they only define how to build URLs, authenticate,
 * and format request bodies.
 *
 * To add a new provider:
 * 1. Create a new file in this directory (e.g., `my-provider.ts`)
 * 2. Export a class extending BaseProvider
 * 3. Import and instantiate it here
 * 4. Add the key-value pair to the `providers` object
 *
 * The provider key (e.g., "openai", "anthropic") becomes the canonical
 * identifier used throughout the system.
 */

import { ExampleProvider } from "./example-provider";

// Import your provider classes here:
// import { AnthropicProvider } from "./anthropic";
// import { OpenAIProvider } from "./openai";
// import { BedrockProvider } from "./bedrock";

/**
 * Singleton provider instances, keyed by canonical provider name.
 *
 * Each key becomes part of the `ModelProviderName` type and is used
 * as the provider identifier in endpoint configurations (e.g.,
 * "claude-opus-4:anthropic" uses "anthropic" as the provider key).
 */
export const providers = {
  "example-provider": new ExampleProvider(),

  // Add your providers here:
  // anthropic: new AnthropicProvider(),
  // openai: new OpenAIProvider(),
  // azure: new AzureOpenAIProvider(),
  // bedrock: new BedrockProvider(),
  // "google-ai-studio": new GoogleProvider(),
  // groq: new GroqProvider(),
  // deepinfra: new DeepInfraProvider(),
} as const;

/**
 * Union type of all registered provider names.
 * Automatically derived from the `providers` object keys.
 *
 * Used for type-safe provider references in endpoint configurations
 * and registry lookups.
 */
export type ModelProviderName = keyof typeof providers;

/**
 * Providers that support the OpenAI Responses API format.
 * Add your provider here if it can handle Responses API requests
 * either natively or through body mapping.
 */
export const ResponsesAPIEnabledProviders: ModelProviderName[] = [
  "example-provider",
];

// Re-export base class for extending
export { BaseProvider } from "./base";
