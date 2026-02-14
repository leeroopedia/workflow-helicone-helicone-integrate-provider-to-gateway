/**
 * Example Endpoint Configurations
 *
 * Defines how each model is deployed across providers, including
 * per-token pricing, supported parameters, and deployment regions.
 *
 * Endpoint keys follow the format: "model-id:provider-name"
 * For example: "example-model-standard:example-provider"
 *
 * Pricing is always per individual token (not per million tokens).
 * To convert from "per million" pricing:
 *   per_token = per_million / 1_000_000
 *
 * For example, $3.00 per 1M input tokens = 0.000003 per token.
 */

import type { ModelProviderConfig } from "../../../../models/types";
import type { ModelProviderName } from "../../../../providers";
import type { ExampleModelName } from "./model";

export const endpoints = {
  // -----------------------------------------------------------------------
  // example-model-standard on the native provider
  // -----------------------------------------------------------------------
  "example-model-standard:example-provider": {
    providerModelId: "example-standard-v1",
    provider: "example-provider" as const,
    author: "example-author" as const,
    pricing: [
      {
        threshold: 0,
        input: 0.0000005, // $0.50 per 1M input tokens
        output: 0.0000015, // $1.50 per 1M output tokens
        cacheMultipliers: {
          cachedInput: 0.1, // Cache hits = 10% of input cost
        },
      },
    ],
    contextLength: 128_000,
    maxCompletionTokens: 8_192,
    supportedParameters: [
      "max_tokens" as const,
      "temperature" as const,
      "top_p" as const,
      "stop" as const,
      "stream" as const,
      "frequency_penalty" as const,
      "presence_penalty" as const,
      "seed" as const,
      "tools" as const,
      "tool_choice" as const,
      "response_format" as const,
      "logprobs" as const,
    ],
    ptbEnabled: true,
    endpointConfigs: {
      "*": {}, // Global default — no region-specific config needed
    },
  },

  // -----------------------------------------------------------------------
  // example-model-pro on the native provider
  // -----------------------------------------------------------------------
  "example-model-pro:example-provider": {
    providerModelId: "example-pro-v1",
    provider: "example-provider" as const,
    author: "example-author" as const,
    pricing: [
      {
        // Base tier: up to 128K context
        threshold: 0,
        input: 0.000003, // $3.00 per 1M input tokens
        output: 0.000015, // $15.00 per 1M output tokens
        cacheMultipliers: {
          cachedInput: 0.1,
          write5m: 1.25, // 5-min cache writes = 125% of input
        },
        thinking: 0.000015, // Thinking tokens = same as output
        image: {
          input: 0.0024, // $2.40 per input image token
        },
      },
      {
        // Extended tier: above 128K context
        threshold: 128_000,
        input: 0.000006, // $6.00 per 1M input tokens
        output: 0.00003, // $30.00 per 1M output tokens
      },
    ],
    contextLength: 200_000,
    maxCompletionTokens: 32_000,
    supportedParameters: [
      "max_tokens" as const,
      "max_completion_tokens" as const,
      "temperature" as const,
      "top_p" as const,
      "top_k" as const,
      "stop" as const,
      "stream" as const,
      "tools" as const,
      "tool_choice" as const,
      "thinking" as const,
      "response_format" as const,
      "structured_outputs" as const,
    ],
    ptbEnabled: true,
    endpointConfigs: {
      "*": {},
    },
  },
} satisfies Partial<
  Record<`${ExampleModelName}:${ModelProviderName}`, ModelProviderConfig>
>;
