# Integrate Provider to Helicone AI Gateway

> Add a new LLM provider to the Helicone AI Gateway with model registration, per-token pricing, and dashboard integration.

## Overview

### What is this?

This workflow provides the complete procedure for adding a new LLM inference provider to the [Helicone](https://github.com/Helicone/helicone) AI Gateway. It covers everything from creating the provider class that defines how the gateway communicates with the provider's API, to registering models with pricing, and making the provider available in the web dashboard.

### Why use this?

Without this workflow, adding a provider requires understanding multiple codebases (backend, frontend, cost calculation), knowing the correct type system, and manually updating several interconnected files. This workflow codifies the process into a repeatable 7-step procedure with validation tooling and a scaffold script.

### When to use this?

Use this when you need to:

- Add a new LLM inference provider to Helicone (e.g., a new cloud AI API)
- Register new models from an existing author on a new provider
- Configure regional pricing for existing models on new deployments

**Example use cases:**
- Integrating Cerebras as a new high-speed inference provider
- Adding DeepSeek models to the existing DeepInfra provider
- Configuring Bedrock regional pricing for Claude models in eu-west-1

---

## Quick Start

### Prerequisites

- Node.js 18+
- TypeScript knowledge (the codebase is entirely TypeScript)
- Access to the target provider's API documentation (pricing, model IDs, auth method)

### Installation

```bash
git clone https://github.com/leeroopedia/workflow-helicone-helicone-integrate-provider-to-gateway.git
cd workflow-helicone-helicone-integrate-provider-to-gateway
npm install
```

### Basic Usage

```bash
# Scaffold a new provider with boilerplate files
npx ts-node scripts/add-provider.ts --name "my-provider" --display "My Provider"

# After filling in the model/endpoint definitions, validate
npx ts-node scripts/validate.ts

# List all registered models and their pricing
npx ts-node scripts/list-models.ts

# Run the test suite
npm test
```

---

## Project Structure

```
workflow-helicone-helicone-integrate-provider-to-gateway/
├── README.md
├── package.json
├── tsconfig.json
├── jest.config.js
├── config/
│   └── provider-template.yaml        # Planning template for new integrations
├── src/
│   ├── providers/                     # Step 1-2: Provider definitions
│   │   ├── base.ts                    # Abstract BaseProvider class
│   │   ├── index.ts                   # Provider registry (singleton instances)
│   │   └── example-provider.ts        # Example: minimal OpenAI-compatible provider
│   ├── models/
│   │   ├── types.ts                   # Core type system (ModelConfig, pricing, etc.)
│   │   └── authors/                   # Step 4-5: Author/model/endpoint definitions
│   │       └── example-provider/
│   │           ├── index.ts           # Author index (aggregates model families)
│   │           ├── metadata.ts        # Author metadata (model count, status)
│   │           └── example-model/
│   │               ├── model.ts       # Model specs (context length, modality)
│   │               └── endpoints.ts   # Pricing and deployment config
│   └── registry/                      # Step 6: Central registry
│       ├── registry.ts                # Main registry with O(1) lookups
│       └── build-indexes.ts           # Index builder for efficient queries
├── web/
│   └── providers.ts                   # Step 3: Dashboard provider metadata
├── scripts/
│   ├── validate.ts                    # Registry validation script
│   ├── add-provider.ts                # Scaffold generator for new providers
│   └── list-models.ts                 # List all models and pricing
├── tests/
│   └── registry.test.ts              # Step 7: Jest tests and snapshots
└── examples/
    └── cerebras-provider.ts           # Complete real-world integration example
```

**Why this structure?** The directory layout mirrors Helicone's actual codebase architecture (`packages/cost/models/`). The `src/providers/` directory maps to provider definitions, `src/models/authors/` uses the author/model/endpoint hierarchy from the real system, and `src/registry/` contains the index-building logic. This makes it straightforward to port code between this workflow repo and the Helicone monorepo.

---

## The 7-Step Integration Process

### Step 1: Create Provider Definition

Create a TypeScript class extending `BaseProvider` in `src/providers/`.

```typescript
// src/providers/my-provider.ts
import { BaseProvider } from "./base";
import type { Endpoint, RequestParams } from "../models/types";

export class MyProvider extends BaseProvider {
  readonly displayName = "My Provider";
  readonly baseUrl = "https://api.myprovider.com/";
  readonly auth = "api-key" as const;
  readonly pricingPages = ["https://myprovider.com/pricing"];
  readonly modelPages = ["https://docs.myprovider.com/models"];

  buildUrl(endpoint: Endpoint, requestParams: RequestParams): string {
    return `${this.baseUrl}v1/chat/completions`;
  }
}
```

For OpenAI-compatible providers, this is all you need. For non-standard providers, override `authenticate()` and/or `buildRequestBody()`.

### Step 2: Register Provider in Index

Add the provider to `src/providers/index.ts`:

```typescript
import { MyProvider } from "./my-provider";

export const providers = {
  // ... existing providers
  "my-provider": new MyProvider(),
} as const;
```

The key (`"my-provider"`) becomes the canonical provider identifier used throughout the system.

### Step 3: Add Provider to Web Dashboard

Add an entry to `web/providers.ts`:

```typescript
{
  id: "my-provider",
  name: "My Provider",
  logoUrl: "/assets/home/providers/my-provider.webp",
  description: "Configure your My Provider API keys",
  docsUrl: "https://docs.helicone.ai/getting-started/integration-methods",
  apiKeyLabel: "My Provider API Key",
  apiKeyPlaceholder: "mp-...",
  relevanceScore: 40,
}
```

### Step 4: Define Model Author and Metadata

Create the author directory structure:

```
src/models/authors/my-provider/
├── index.ts          # Aggregates all model families
├── metadata.ts       # Author metadata
└── my-model/
    ├── model.ts      # Model specifications
    └── endpoints.ts  # Pricing and deployment config
```

Model definition (`model.ts`):

```typescript
import type { ModelConfig } from "../../../models/types";

export const models = {
  "my-model-v1": {
    name: "My Model V1",
    author: "my-author",
    description: "General-purpose text generation model",
    contextLength: 128_000,
    maxOutputTokens: 8_192,
    created: "2025-01-01T00:00:00.000Z",
    modality: { inputs: ["text"], outputs: ["text"] },
    tokenizer: "GPT",
  },
} satisfies Record<string, ModelConfig>;
```

### Step 5: Configure Endpoint Pricing

Define pricing in `endpoints.ts`. **Pricing is always per individual token**, not per million:

```typescript
export const endpoints = {
  "my-model-v1:my-provider": {
    providerModelId: "my-model-v1",
    provider: "my-provider",
    author: "my-author",
    pricing: [{
      threshold: 0,
      input: 0.000001,    // $1.00 per 1M input tokens
      output: 0.000003,   // $3.00 per 1M output tokens
    }],
    contextLength: 128_000,
    maxCompletionTokens: 8_192,
    supportedParameters: ["max_tokens", "temperature", "stream", "tools"],
    ptbEnabled: true,
    endpointConfigs: { "*": {} },
  },
} satisfies Partial<Record<string, ModelProviderConfig>>;
```

### Step 6: Update Central Registry

Import the author's models and endpoints in `src/registry/registry.ts`:

```typescript
import { myModels, myEndpointConfig } from "../models/authors/my-provider";

const allModels = {
  ...existingModels,
  ...myModels,
};

const modelProviderConfigs = {
  ...existingConfigs,
  ...myEndpointConfig,
};
```

### Step 7: Create Tests and Update Snapshots

Run the validation script and update test snapshots:

```bash
# Validate the registry
npx ts-node scripts/validate.ts --verbose

# Run tests (update snapshots on first run)
npm run test:update
```

---

## Configuration

### Pricing Tiers

Models can have threshold-based pricing for different context window sizes:

| Parameter | Description | Example |
|-----------|-------------|---------|
| `threshold` | Context length where this tier starts | `0` (base), `128000` (extended) |
| `input` | Cost per input token | `0.000003` ($3/1M) |
| `output` | Cost per output token | `0.000015` ($15/1M) |
| `cacheMultipliers.cachedInput` | Cache hit multiplier on input cost | `0.1` (10% of input) |
| `cacheMultipliers.write5m` | 5-min cache write multiplier | `1.25` (125% of input) |
| `thinking` | Cost per thinking/reasoning token | `0.000015` |
| `image.input` | Cost per image input token | `0.0024` |
| `web_search` | Cost per web search invocation | `0.03` |

### Authentication Methods

| Method | Description | When to use |
|--------|-------------|-------------|
| `api-key` | Standard Bearer token auth | Most OpenAI-compatible providers |
| `oauth` | OAuth 2.0 flow | Google AI Studio |
| `aws-signature` | AWS Signature V4 | Amazon Bedrock |
| `service_account` | Service account JSON | Google Vertex AI |

### Endpoint Configs

The `endpointConfigs` field supports regional deployments:

```typescript
endpointConfigs: {
  "*": {},                           // Global default
  "us-east-1": { region: "us-east-1" },  // AWS region
  "europe-west1": { location: "europe-west1" },  // GCP region
}
```

---

## Detailed Usage

### Using the Scaffold Script

The fastest way to start a new integration:

```bash
npx ts-node scripts/add-provider.ts \
  --name "cerebras" \
  --display "Cerebras" \
  --base-url "https://api.cerebras.ai/"
```

This generates all boilerplate files with TODO markers for the provider-specific values.

### Validation

The validation script checks the entire registry for consistency:

```bash
npx ts-node scripts/validate.ts --verbose
```

It validates:
- All models have required fields (name, author, context length, etc.)
- All endpoints have valid pricing (non-negative, at least one tier)
- All provider references point to registered providers
- Index lookups return expected results
- Reverse lookups (providerModelId → config) work

### Listing Models

View all registered models with their pricing:

```bash
# All models
npx ts-node scripts/list-models.ts

# Filter by provider
npx ts-node scripts/list-models.ts --provider example-provider

# JSON output for scripting
npx ts-node scripts/list-models.ts --json
```

---

## Development

### Running Tests

```bash
# Run all tests
npm test

# Update snapshots after changing models/pricing
npm run test:update

# Run with verbose output
npx jest --verbose tests/registry.test.ts
```

### Code Style

- TypeScript strict mode enabled
- Use `satisfies` for type-safe object literals
- Pricing in per-token units (not per-million)
- Model IDs use exact API identifiers
- Provider keys are lowercase, hyphenated

---

## References

- [Helicone Repository](https://github.com/Helicone/helicone)
- [Helicone AI Gateway Docs](https://docs.helicone.ai/gateway/integrations/overview)
- [Original Integration Guide](https://github.com/Helicone/helicone/blob/main/INTEGRATE_PROVIDER_TO_GATEWAY.md) in the Helicone monorepo
- [Model Data Population Guide](https://github.com/Helicone/helicone/blob/main/packages/cost/models/AUTHORS_DATA_POPULATION.md)

### Key Source Files in Helicone

| File | Purpose |
|------|---------|
| `packages/cost/models/providers/base.ts` | BaseProvider abstract class |
| `packages/cost/models/providers/index.ts` | Provider registry |
| `packages/cost/models/types.ts` | Core type definitions |
| `packages/cost/models/registry.ts` | Central model registry |
| `packages/cost/models/build-indexes.ts` | O(1) index builder |
| `web/data/providers.ts` | Dashboard provider metadata |
| `packages/__tests__/cost/registrySnapshots.test.ts` | Registry snapshot tests |

---

## License

MIT
