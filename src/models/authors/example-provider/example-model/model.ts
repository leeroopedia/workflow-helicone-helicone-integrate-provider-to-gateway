/**
 * Example Model Definitions
 *
 * Defines the model specifications for the "example-provider" author.
 * Each model entry includes metadata from the provider's documentation:
 * context window, output limits, modality, and tokenizer.
 *
 * Model IDs should match the exact API model identifiers, not marketing names.
 * For example, use "gpt-4-turbo-preview" not "GPT-4 Turbo".
 */

import type { ModelConfig } from "../../../../models/types";

export const models = {
  "example-model-standard": {
    name: "Example Model Standard",
    author: "example-author" as const,
    description:
      "A standard-tier model for general-purpose text generation with " +
      "strong instruction following and 128K context window.",
    contextLength: 128_000,
    maxOutputTokens: 8_192,
    created: "2025-01-15T00:00:00.000Z",
    modality: {
      inputs: ["text" as const],
      outputs: ["text" as const],
    },
    tokenizer: "GPT" as const,
  },

  "example-model-pro": {
    name: "Example Model Pro",
    author: "example-author" as const,
    description:
      "A high-capability model with multimodal inputs (text + image), " +
      "extended output, and support for function calling.",
    contextLength: 200_000,
    maxOutputTokens: 32_000,
    created: "2025-03-01T00:00:00.000Z",
    modality: {
      inputs: ["text" as const, "image" as const],
      outputs: ["text" as const],
    },
    tokenizer: "GPT" as const,
  },
} satisfies Record<string, ModelConfig>;

/** Type-safe union of model names defined in this file */
export type ExampleModelName = keyof typeof models;
