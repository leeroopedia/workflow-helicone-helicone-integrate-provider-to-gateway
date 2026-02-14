/**
 * Central Model Registry
 *
 * Aggregates all author models and endpoint configurations, then builds
 * O(1) lookup indexes for efficient runtime queries. This is the main
 * entry point for model resolution, pricing lookup, and provider routing.
 *
 * To add a new author:
 * 1. Import the author's models and endpoint configs
 * 2. Spread them into `allModels` and `modelProviderConfigs`
 * 3. Update registry-types.ts to include the new types
 */

import type {
  ModelConfig,
  ModelProviderConfig,
  Endpoint,
  UserEndpointConfig,
} from "../models/types";
import { ModelProviderName, providers } from "../providers";
import { buildIndexes, ModelIndexes } from "./build-indexes";

// ---------------------------------------------------------------------------
// Import all author models and endpoint configs
// ---------------------------------------------------------------------------

import {
  exampleProviderModels,
  exampleProviderEndpointConfig,
} from "../models/authors/example-provider";

// Add new author imports here:
// import { anthropicModels, anthropicEndpointConfig } from "../models/authors/anthropic";
// import { openaiModels, openaiEndpointConfig } from "../models/authors/openai";

// ---------------------------------------------------------------------------
// Aggregate all models
// ---------------------------------------------------------------------------

const allModels = {
  ...exampleProviderModels,
  // ...anthropicModels,
  // ...openaiModels,
} satisfies Record<string, ModelConfig>;

// ---------------------------------------------------------------------------
// Aggregate all endpoint configs
// ---------------------------------------------------------------------------

const modelProviderConfigs = {
  ...exampleProviderEndpointConfig,
  // ...anthropicEndpointConfig,
  // ...openaiEndpointConfig,
} satisfies Record<string, ModelProviderConfig>;

// ---------------------------------------------------------------------------
// Archived endpoint configs (deprecated versions kept for billing lookups)
// ---------------------------------------------------------------------------

const archivedModelProviderConfigs = {} satisfies Record<
  string,
  ModelProviderConfig
>;

// ---------------------------------------------------------------------------
// Build indexes at module load time
// ---------------------------------------------------------------------------

const indexes: ModelIndexes = buildIndexes(
  modelProviderConfigs,
  archivedModelProviderConfigs
);

// ---------------------------------------------------------------------------
// Registry API
// ---------------------------------------------------------------------------

/** Type-safe model name union */
export type ModelName = keyof typeof allModels;

/** Type-safe endpoint config ID union */
export type ModelProviderConfigId = keyof typeof modelProviderConfigs;

function getAllModelIds(): ModelName[] {
  return Object.keys(allModels) as ModelName[];
}

function getAllModelsWithIds(): Record<ModelName, ModelConfig> {
  return allModels;
}

function getEndpointsByModel(model: string): Endpoint[] {
  return indexes.modelToEndpoints.get(model) || [];
}

function getModelProviderConfig(
  model: string,
  provider: string
): ModelProviderConfig | null {
  const configId = `${model}:${provider}`;
  return indexes.endpointConfigIdToEndpointConfig.get(configId) || null;
}

function getModelProviderConfigByProviderModelId(
  providerModelId: string,
  provider: ModelProviderName
): ModelProviderConfig | null {
  const key = `${providerModelId}:${provider}`;
  return (
    indexes.providerModelIdToConfig.get(key) ||
    indexes.providerModelIdAliasToConfig.get(key) ||
    null
  );
}

function getModelProviderConfigs(model: string): ModelProviderConfig[] {
  return indexes.modelToEndpointConfigs.get(model) || [];
}

function getModelProviders(model: string): Set<ModelProviderName> {
  return indexes.modelToProviders.get(model) || new Set();
}

function getProviderModels(provider: string): Set<string> {
  return (
    indexes.providerToModels.get(provider as ModelProviderName) || new Set()
  );
}

function getPtbEndpoints(model: string): Endpoint[] {
  return indexes.modelToPtbEndpoints.get(model) || [];
}

function getPtbEndpointsByProvider(
  model: string,
  provider: string
): Endpoint[] {
  const configId = `${model}:${provider}`;
  return indexes.modelProviderIdToPtbEndpoints.get(configId) || [];
}

function createPassthroughEndpoint(
  modelName: string,
  provider: ModelProviderName,
  userEndpointConfig: UserEndpointConfig
): Endpoint {
  const providerInstance = providers[provider];

  const endpointConfig: ModelProviderConfig = {
    providerModelId: modelName,
    ptbEnabled: false,
    provider,
    author: "passthrough",
    pricing: [{ threshold: 0, input: 0, output: 0 }],
    contextLength: 0,
    maxCompletionTokens: 0,
    supportedParameters: [],
    supportedPlugins: providerInstance?.supportedPlugins?.length
      ? providerInstance.supportedPlugins
      : undefined,
    endpointConfigs: {},
  };

  return {
    modelConfig: endpointConfig,
    userConfig: userEndpointConfig,
    provider,
    author: "passthrough",
    providerModelId: modelName,
    supportedParameters: [],
    pricing: endpointConfig.pricing,
    contextLength: 0,
    maxCompletionTokens: 0,
    ptbEnabled: false,
  };
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

/**
 * The registry object — main API for model/endpoint lookups.
 *
 * @example
 * import { registry } from "./registry/registry";
 *
 * // Get all model IDs
 * const models = registry.getAllModelIds();
 *
 * // Look up endpoints for a model
 * const endpoints = registry.getEndpointsByModel("example-model-pro");
 *
 * // Get pricing config for a specific model-provider pair
 * const config = registry.getModelProviderConfig("example-model-pro", "example-provider");
 */
export const registry = {
  getAllModelIds,
  getAllModelsWithIds,
  getEndpointsByModel,
  getModelProviderConfig,
  getModelProviderConfigByProviderModelId,
  getModelProviderConfigs,
  getModelProviders,
  getProviderModels,
  getPtbEndpoints,
  getPtbEndpointsByProvider,
  createPassthroughEndpoint,
};
