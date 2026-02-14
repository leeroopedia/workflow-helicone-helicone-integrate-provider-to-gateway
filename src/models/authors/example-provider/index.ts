/**
 * Example Provider Author Index
 *
 * Aggregates all model definitions and endpoint configurations from
 * this author's model families into single exports for the registry.
 *
 * Each model family lives in its own subdirectory with:
 * - model.ts: Model specifications (context length, modality, etc.)
 * - endpoints.ts: Provider-specific pricing and deployment config
 *
 * This index file collects them all and re-exports as flat objects.
 */

import type { ModelConfig, ModelProviderConfig } from "../../types";

// Import models from each model family
import { models as exampleModels } from "./example-model/model";

// Import endpoints from each model family
import { endpoints as exampleEndpoints } from "./example-model/endpoints";

/**
 * All models from this author, keyed by model ID.
 */
export const exampleProviderModels = {
  ...exampleModels,
} satisfies Record<string, ModelConfig>;

/**
 * All endpoint configurations from this author, keyed by "model:provider".
 */
export const exampleProviderEndpointConfig = {
  ...exampleEndpoints,
} satisfies Record<string, ModelProviderConfig>;
