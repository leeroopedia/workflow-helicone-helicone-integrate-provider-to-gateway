/**
 * Index Builder
 *
 * Builds O(1) lookup maps from the flat registry data for efficient
 * runtime queries. Called once at initialization to create indexes for:
 *
 * - Model → Endpoints (all providers serving this model)
 * - Provider → Models (all models available on a provider)
 * - Model:Provider → Config (direct config lookup)
 * - ProviderModelId → Config (reverse lookup from provider's model ID)
 * - Model → PTB Endpoints (pass-through billing endpoints)
 *
 * All indexes are immutable after construction.
 */

import type { ModelProviderName } from "../providers";
import type {
  Endpoint,
  ModelProviderConfig,
  EndpointConfig,
  UserEndpointConfig,
} from "../models/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ModelProviderEntry {
  provider: ModelProviderName;
  config: ModelProviderConfig;
  ptbEndpoints: Endpoint[];
}

export interface ModelIndexes {
  /** ModelProviderConfigId → ModelProviderConfig */
  endpointConfigIdToEndpointConfig: Map<string, ModelProviderConfig>;
  /** EndpointId → resolved Endpoint */
  endpointIdToEndpoint: Map<string, Endpoint>;
  /** ModelName → PTB-enabled Endpoints */
  modelToPtbEndpoints: Map<string, Endpoint[]>;
  /** ModelProviderConfigId → PTB-enabled Endpoints */
  modelProviderIdToPtbEndpoints: Map<string, Endpoint[]>;
  /** Provider → Set of model names */
  providerToModels: Map<ModelProviderName, Set<string>>;
  /** ModelName → all ModelProviderConfigs */
  modelToEndpointConfigs: Map<string, ModelProviderConfig[]>;
  /** ModelName → Set of provider names */
  modelToProviders: Map<string, Set<ModelProviderName>>;
  /** ModelName → all Endpoints */
  modelToEndpoints: Map<string, Endpoint[]>;
  /** ModelName → ModelProviderEntry[] */
  modelToProviderData: Map<string, ModelProviderEntry[]>;
  /** ModelProviderConfigId → ModelProviderEntry */
  modelProviderToData: Map<string, ModelProviderEntry>;
  /** "providerModelId:provider" → ModelProviderConfig */
  providerModelIdToConfig: Map<string, ModelProviderConfig>;
  /** "alias:provider" → ModelProviderConfig */
  providerModelIdAliasToConfig: Map<string, ModelProviderConfig>;
  /** "model:provider:version" → archived config */
  modelToArchivedEndpointConfigs: Map<string, ModelProviderConfig>;
}

// ---------------------------------------------------------------------------
// Merge Helper
// ---------------------------------------------------------------------------

/**
 * Merge a base ModelProviderConfig with a deployment-specific EndpointConfig
 * to produce a fully resolved Endpoint.
 */
function mergeConfigs(
  modelProviderConfig: ModelProviderConfig,
  endpointConfig: EndpointConfig,
  deploymentId: string
): Endpoint {
  const userConfig: UserEndpointConfig = {
    region: deploymentId,
    location: deploymentId,
    projectId: endpointConfig.projectId,
    deploymentName: endpointConfig.deploymentName,
    resourceName: endpointConfig.resourceName,
    crossRegion: endpointConfig.crossRegion ?? modelProviderConfig.crossRegion,
  };

  return {
    author: modelProviderConfig.author,
    modelConfig: modelProviderConfig,
    userConfig,
    provider: modelProviderConfig.provider,
    providerModelId:
      endpointConfig.providerModelId ?? modelProviderConfig.providerModelId,
    pricing: endpointConfig.pricing ?? modelProviderConfig.pricing,
    contextLength:
      endpointConfig.contextLength ?? modelProviderConfig.contextLength,
    maxCompletionTokens:
      endpointConfig.maxCompletionTokens ??
      modelProviderConfig.maxCompletionTokens,
    ptbEnabled: endpointConfig.ptbEnabled ?? modelProviderConfig.ptbEnabled,
    version: endpointConfig.version ?? modelProviderConfig.version,
    supportedParameters: modelProviderConfig.supportedParameters,
    unsupportedParameters: modelProviderConfig.unsupportedParameters,
    priority: endpointConfig.priority ?? modelProviderConfig.priority,
  };
}

// ---------------------------------------------------------------------------
// Index Builder
// ---------------------------------------------------------------------------

/**
 * Build all lookup indexes from registry data.
 *
 * @param modelProviderConfigs - Active endpoint configurations
 * @param archivedModelProviderConfigs - Archived/deprecated configurations
 * @returns ModelIndexes with O(1) lookup maps
 */
export function buildIndexes(
  modelProviderConfigs: Record<string, ModelProviderConfig>,
  archivedModelProviderConfigs: Record<string, ModelProviderConfig> = {}
): ModelIndexes {
  const endpointIdToEndpoint = new Map<string, Endpoint>();
  const endpointConfigIdToEndpointConfig = new Map<
    string,
    ModelProviderConfig
  >();
  const modelToPtbEndpoints = new Map<string, Endpoint[]>();
  const endpointConfigIdToPtbEndpoints = new Map<string, Endpoint[]>();
  const providerToModels = new Map<ModelProviderName, Set<string>>();
  const modelToEndpointConfigs = new Map<string, ModelProviderConfig[]>();
  const modelToProviders = new Map<string, Set<ModelProviderName>>();
  const modelToEndpoints = new Map<string, Endpoint[]>();
  const modelToProviderData = new Map<string, ModelProviderEntry[]>();
  const modelProviderToData = new Map<string, ModelProviderEntry>();
  const providerModelIdToConfig = new Map<string, ModelProviderConfig>();
  const providerModelIdAliasToConfig = new Map<string, ModelProviderConfig>();
  const modelToArchivedEndpointConfigs = new Map<
    string,
    ModelProviderConfig
  >();

  for (const [configKey, config] of Object.entries(modelProviderConfigs)) {
    const [modelName, provider] = configKey.split(":") as [
      string,
      ModelProviderName
    ];

    // Store base config for BYOK lookups
    endpointConfigIdToEndpointConfig.set(configKey, config);

    // Store providerModelId → config mapping
    const providerModelIdKey = `${config.providerModelId}:${config.provider}`;
    providerModelIdToConfig.set(providerModelIdKey, config);

    // Store aliases
    if (config.providerModelIdAliases?.length) {
      for (const alias of config.providerModelIdAliases) {
        providerModelIdAliasToConfig.set(`${alias}:${config.provider}`, config);
      }
    }

    // Track provider → models
    if (!providerToModels.has(provider)) {
      providerToModels.set(provider, new Set());
    }
    providerToModels.get(provider)!.add(modelName);

    // Track model → endpoint configs
    if (!modelToEndpointConfigs.has(modelName)) {
      modelToEndpointConfigs.set(modelName, []);
    }
    modelToEndpointConfigs.get(modelName)!.push(config);

    // Track model → providers
    if (!modelToProviders.has(modelName)) {
      modelToProviders.set(modelName, new Set());
    }
    modelToProviders.get(modelName)!.add(provider);

    // Build provider data entry
    if (!modelToProviderData.has(modelName)) {
      modelToProviderData.set(modelName, []);
    }

    const providerData: ModelProviderEntry = {
      provider,
      config,
      ptbEndpoints: [],
    };
    modelToProviderData.get(modelName)!.push(providerData);
    modelProviderToData.set(configKey, providerData);

    // Create an endpoint for each deployment
    for (const [deploymentId, deploymentConfig] of Object.entries(
      config.endpointConfigs
    )) {
      const endpointKey = `${configKey}:${deploymentId}`;
      const endpoint = mergeConfigs(config, deploymentConfig, deploymentId);
      endpointIdToEndpoint.set(endpointKey, endpoint);

      // Add to all endpoints index
      if (!modelToEndpoints.has(modelName)) {
        modelToEndpoints.set(modelName, []);
      }
      modelToEndpoints.get(modelName)!.push(endpoint);

      // Add to PTB index if enabled
      if (endpoint.ptbEnabled) {
        if (!modelToPtbEndpoints.has(modelName)) {
          modelToPtbEndpoints.set(modelName, []);
        }
        modelToPtbEndpoints.get(modelName)!.push(endpoint);

        if (!endpointConfigIdToPtbEndpoints.has(configKey)) {
          endpointConfigIdToPtbEndpoints.set(configKey, []);
        }
        endpointConfigIdToPtbEndpoints.get(configKey)!.push(endpoint);

        providerData.ptbEndpoints.push(endpoint);
      }
    }
  }

  // Index archived configs
  for (const [versionKey, archivedConfig] of Object.entries(
    archivedModelProviderConfigs
  )) {
    modelToArchivedEndpointConfigs.set(versionKey, archivedConfig);
  }

  // Sort endpoints by cost (ascending) for consistent routing
  const sortByCost = (a: Endpoint, b: Endpoint) => {
    const aCost = (a.pricing[0]?.input ?? 0) + (a.pricing[0]?.output ?? 0);
    const bCost = (b.pricing[0]?.input ?? 0) + (b.pricing[0]?.output ?? 0);
    return aCost - bCost;
  };

  modelToEndpoints.forEach((endpoints) => endpoints.sort(sortByCost));
  modelToPtbEndpoints.forEach((endpoints) => endpoints.sort(sortByCost));
  endpointConfigIdToPtbEndpoints.forEach((endpoints) =>
    endpoints.sort(sortByCost)
  );
  modelToProviderData.forEach((list) =>
    list.forEach((pd) => pd.ptbEndpoints.sort(sortByCost))
  );

  return {
    endpointConfigIdToEndpointConfig,
    endpointIdToEndpoint,
    modelToPtbEndpoints,
    modelProviderIdToPtbEndpoints: endpointConfigIdToPtbEndpoints,
    providerToModels,
    modelToEndpointConfigs,
    modelToProviders,
    modelToEndpoints,
    modelToProviderData,
    modelProviderToData,
    providerModelIdToConfig,
    providerModelIdAliasToConfig,
    modelToArchivedEndpointConfigs,
  };
}
