/**
 * Registry Snapshot Tests
 *
 * Validates that the model registry is correctly configured by checking:
 * 1. All models and endpoints build without errors
 * 2. Index lookups return expected results
 * 3. Pricing configurations are consistent
 * 4. PTB endpoints are properly indexed
 *
 * Run with: npx ts-node scripts/validate.ts (for basic checks)
 * Or:       npx jest tests/registry.test.ts (for full test suite)
 *
 * After adding a new provider or model, update snapshots with:
 *   npx jest --updateSnapshot tests/registry.test.ts
 */

import { registry } from "../src/registry/registry";
import { providers } from "../src/providers";
import { buildIndexes } from "../src/registry/build-indexes";
import {
  exampleProviderModels,
  exampleProviderEndpointConfig,
} from "../src/models/authors/example-provider";

// ---------------------------------------------------------------------------
// Registry Structure Tests
// ---------------------------------------------------------------------------

describe("Registry Structure", () => {
  test("all models are registered", () => {
    const modelIds = registry.getAllModelIds();
    expect(modelIds.length).toBeGreaterThan(0);
    expect(modelIds).toContain("example-model-standard");
    expect(modelIds).toContain("example-model-pro");
  });

  test("models have valid configurations", () => {
    const models = registry.getAllModelsWithIds();
    for (const [id, config] of Object.entries(models)) {
      expect(config.name).toBeTruthy();
      expect(config.author).toBeTruthy();
      expect(config.contextLength).toBeGreaterThan(0);
      expect(config.maxOutputTokens).toBeGreaterThan(0);
      expect(config.modality.inputs.length).toBeGreaterThan(0);
      expect(config.modality.outputs.length).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// Endpoint Configuration Tests
// ---------------------------------------------------------------------------

describe("Endpoint Configurations", () => {
  test("each model has at least one endpoint", () => {
    const modelIds = registry.getAllModelIds();
    for (const modelId of modelIds) {
      const endpoints = registry.getEndpointsByModel(modelId);
      expect(endpoints.length).toBeGreaterThan(0);
    }
  });

  test("endpoint pricing is valid", () => {
    const modelIds = registry.getAllModelIds();
    for (const modelId of modelIds) {
      const configs = registry.getModelProviderConfigs(modelId);
      for (const config of configs) {
        expect(config.pricing.length).toBeGreaterThan(0);
        for (const tier of config.pricing) {
          expect(tier.threshold).toBeGreaterThanOrEqual(0);
          expect(tier.input).toBeGreaterThanOrEqual(0);
          expect(tier.output).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  test("provider model IDs are set", () => {
    const modelIds = registry.getAllModelIds();
    for (const modelId of modelIds) {
      const configs = registry.getModelProviderConfigs(modelId);
      for (const config of configs) {
        expect(config.providerModelId).toBeTruthy();
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Provider Registry Tests
// ---------------------------------------------------------------------------

describe("Provider Registry", () => {
  test("all endpoint providers exist in provider registry", () => {
    const modelIds = registry.getAllModelIds();
    for (const modelId of modelIds) {
      const modelProviders = registry.getModelProviders(modelId);
      for (const provider of modelProviders) {
        expect(providers).toHaveProperty(provider);
      }
    }
  });

  test("provider models are retrievable", () => {
    const providerModels = registry.getProviderModels("example-provider");
    expect(providerModels.size).toBeGreaterThan(0);
    expect(providerModels.has("example-model-standard")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// PTB (Pass-Through Billing) Tests
// ---------------------------------------------------------------------------

describe("Pass-Through Billing", () => {
  test("PTB endpoints are indexed", () => {
    const ptbEndpoints = registry.getPtbEndpoints("example-model-standard");
    expect(ptbEndpoints.length).toBeGreaterThan(0);
    for (const endpoint of ptbEndpoints) {
      expect(endpoint.ptbEnabled).toBe(true);
    }
  });

  test("PTB endpoints by provider work", () => {
    const endpoints = registry.getPtbEndpointsByProvider(
      "example-model-standard",
      "example-provider"
    );
    expect(endpoints.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Index Builder Tests
// ---------------------------------------------------------------------------

describe("Index Builder", () => {
  test("builds indexes from endpoint configs", () => {
    const indexes = buildIndexes(exampleProviderEndpointConfig as any);

    expect(indexes.endpointIdToEndpoint.size).toBeGreaterThan(0);
    expect(indexes.providerToModels.size).toBeGreaterThan(0);
    expect(indexes.modelToEndpoints.size).toBeGreaterThan(0);
  });

  test("endpoints are sorted by cost ascending", () => {
    const indexes = buildIndexes(exampleProviderEndpointConfig as any);

    indexes.modelToEndpoints.forEach((endpoints) => {
      for (let i = 1; i < endpoints.length; i++) {
        const prevCost =
          (endpoints[i - 1].pricing[0]?.input ?? 0) +
          (endpoints[i - 1].pricing[0]?.output ?? 0);
        const currCost =
          (endpoints[i].pricing[0]?.input ?? 0) +
          (endpoints[i].pricing[0]?.output ?? 0);
        expect(currCost).toBeGreaterThanOrEqual(prevCost);
      }
    });
  });
});

// ---------------------------------------------------------------------------
// Passthrough Endpoint Tests
// ---------------------------------------------------------------------------

describe("Passthrough Endpoints", () => {
  test("creates passthrough endpoint for unknown models", () => {
    const endpoint = registry.createPassthroughEndpoint(
      "unknown-model",
      "example-provider",
      {}
    );
    expect(endpoint.author).toBe("passthrough");
    expect(endpoint.providerModelId).toBe("unknown-model");
    expect(endpoint.ptbEnabled).toBe(false);
    expect(endpoint.pricing[0].input).toBe(0);
    expect(endpoint.pricing[0].output).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Pricing Snapshot
// ---------------------------------------------------------------------------

describe("Pricing Snapshots", () => {
  test("pricing configuration snapshot", () => {
    const pricing: Record<string, any> = {};
    const modelIds = registry.getAllModelIds();

    for (const modelId of modelIds) {
      const configs = registry.getModelProviderConfigs(modelId);
      for (const config of configs) {
        const key = `${modelId}:${config.provider}`;
        pricing[key] = {
          providerModelId: config.providerModelId,
          pricing: config.pricing,
          ptbEnabled: config.ptbEnabled,
        };
      }
    }

    expect(pricing).toMatchSnapshot();
  });
});
