/**
 * Real-World Example: Cerebras Provider Integration
 *
 * This file shows a complete, real-world provider integration for Cerebras,
 * one of the simplest OpenAI-compatible providers. It demonstrates the
 * minimal code needed to integrate a new provider.
 *
 * In Helicone's actual codebase, this provider is at:
 *   packages/cost/models/providers/cerebras.ts
 *
 * This file is for reference only and is NOT part of the active registry.
 */

// ============================================================================
// Step 1: Provider Class (packages/cost/models/providers/cerebras.ts)
// ============================================================================

import { BaseProvider } from "../src/providers/base";
import type {
  Endpoint,
  RequestParams,
  ModelConfig,
  ModelProviderConfig,
  AuthorMetadata,
} from "../src/models/types";

export class CerebrasProvider extends BaseProvider {
  readonly displayName = "Cerebras";
  readonly baseUrl = "https://api.cerebras.ai/";
  readonly auth = "api-key" as const;
  readonly pricingPages = ["https://www.cerebras.ai/pricing"];
  readonly modelPages = ["https://inference-docs.cerebras.ai/models/overview/"];

  buildUrl(endpoint: Endpoint, requestParams: RequestParams): string {
    return `${this.baseUrl}v1/chat/completions`;
  }
}

// ============================================================================
// Step 2: Model Definitions (packages/cost/models/authors/cerebras/llama-4/model.ts)
// ============================================================================

const cerebrasLlama4Models = {
  "llama-4-scout-17b-16e": {
    name: "Llama 4 Scout 17B 16E",
    author: "meta-llama" as const,
    description: "Meta's Llama 4 Scout model hosted on Cerebras",
    contextLength: 512_000,
    maxOutputTokens: 128_000,
    created: "2025-04-05T00:00:00.000Z",
    modality: { inputs: ["text" as const, "image" as const], outputs: ["text" as const] },
    tokenizer: "Llama4" as const,
  },
} satisfies Record<string, ModelConfig>;

// ============================================================================
// Step 3: Endpoint Configuration (packages/cost/models/authors/cerebras/llama-4/endpoints.ts)
// ============================================================================

const cerebrasLlama4Endpoints = {
  "llama-4-scout-17b-16e:cerebras": {
    providerModelId: "llama-4-scout-17b-16e",
    provider: "cerebras" as any,  // Would be typed as ModelProviderName in real code
    author: "meta-llama" as const,
    pricing: [
      {
        threshold: 0,
        input: 0.0000001,   // $0.10 per 1M input tokens
        output: 0.0000001,  // $0.10 per 1M output tokens
      },
    ],
    contextLength: 131_072,
    maxCompletionTokens: 128_000,
    supportedParameters: [
      "max_tokens" as const,
      "max_completion_tokens" as const,
      "temperature" as const,
      "top_p" as const,
      "stream" as const,
      "stop" as const,
      "seed" as const,
      "tools" as const,
      "tool_choice" as const,
      "response_format" as const,
    ],
    ptbEnabled: true,
    endpointConfigs: {
      "*": {},
    },
  },
} satisfies Record<string, ModelProviderConfig>;

// ============================================================================
// Step 4: Author Metadata (packages/cost/models/authors/cerebras/metadata.ts)
// ============================================================================

const cerebrasMetadata = {
  name: "Cerebras",
  slug: "cerebras",
  modelCount: Object.keys(cerebrasLlama4Models).length,
  supported: true,
} satisfies AuthorMetadata;

// ============================================================================
// Step 5: Dashboard Entry (web/data/providers.ts)
// ============================================================================

const cerebrasDashboardEntry = {
  id: "cerebras",
  name: "Cerebras",
  logoUrl: "/assets/home/providers/cerebras.webp",
  description: "Configure your Cerebras API keys for ultra-fast inference",
  docsUrl: "https://docs.helicone.ai/getting-started/integration-methods",
  apiKeyLabel: "Cerebras API Key",
  apiKeyPlaceholder: "csk-...",
  relevanceScore: 50,
};

// ============================================================================
// Summary
// ============================================================================

console.log("Cerebras Provider Integration Example");
console.log("=====================================");
console.log(`Provider: ${new CerebrasProvider().displayName}`);
console.log(`Base URL: ${new CerebrasProvider().baseUrl}`);
console.log(`Auth: ${new CerebrasProvider().auth}`);
console.log(`Models: ${Object.keys(cerebrasLlama4Models).length}`);
console.log(`Endpoints: ${Object.keys(cerebrasLlama4Endpoints).length}`);
console.log(`Metadata: ${JSON.stringify(cerebrasMetadata, null, 2)}`);
