/**
 * Core Type Definitions
 *
 * Defines the type system for the model registry. The hierarchy is:
 *
 *   Author → Model → Endpoint (Model + Provider + Deployment)
 *
 * - Author: A company that creates models (e.g., Anthropic, OpenAI)
 * - Model: A specific model definition (e.g., claude-opus-4, gpt-4o)
 * - Endpoint: A model deployed on a specific provider with pricing
 *   (e.g., claude-opus-4 on Bedrock us-east-1)
 *
 * Pricing uses per-token rates with optional threshold-based tiers
 * for different context window sizes.
 */

import type { ModelProviderName } from "../providers";

// ---------------------------------------------------------------------------
// Author Types
// ---------------------------------------------------------------------------

/**
 * Metadata about a model author (the company that created the models).
 */
export interface AuthorMetadata {
  /** Total number of models from this author in the registry */
  modelCount: number;
  /** Whether this author's integration is complete and active */
  supported: boolean;
  /** Display name (e.g., "Anthropic") */
  name?: string;
  /** URL-safe slug (e.g., "anthropic") */
  slug?: string;
  /** Short description of the author */
  description?: string;
  /** Author's website URL */
  website?: string;
  /** Author's API documentation URL */
  apiUrl?: string;
}

/**
 * Known author identifiers. Add new authors here when integrating
 * models from a new company.
 */
export const AUTHORS = [
  "anthropic",
  "openai",
  "google",
  "meta-llama",
  "mistral",
  "amazon",
  "microsoft",
  "nvidia",
  "deepseek",
  "qwen",
  "xai",
  "example-author",
] as const;

export type AuthorName = (typeof AUTHORS)[number] | "passthrough";

// ---------------------------------------------------------------------------
// Modality Types
// ---------------------------------------------------------------------------

export type InputModality = "text" | "image" | "audio" | "video";
export type OutputModality = "text" | "image" | "audio" | "video";

export interface Modality {
  inputs: InputModality[];
  outputs: OutputModality[];
}

// ---------------------------------------------------------------------------
// Response Format
// ---------------------------------------------------------------------------

export type ResponseFormat = "ANTHROPIC" | "OPENAI" | "GOOGLE";

// ---------------------------------------------------------------------------
// Tokenizer Types
// ---------------------------------------------------------------------------

export type Tokenizer =
  | "Claude"
  | "GPT"
  | "Llama"
  | "Llama3"
  | "Llama4"
  | "Gemini"
  | "Mistral"
  | "DeepSeek"
  | "Grok"
  | "Custom";

// ---------------------------------------------------------------------------
// Parameter Types
// ---------------------------------------------------------------------------

/**
 * Standard parameters that models can support.
 * Used to declare which parameters each endpoint accepts.
 */
export type StandardParameter =
  | "max_tokens"
  | "max_completion_tokens"
  | "temperature"
  | "top_p"
  | "top_k"
  | "stop"
  | "stream"
  | "frequency_penalty"
  | "presence_penalty"
  | "repetition_penalty"
  | "seed"
  | "tools"
  | "tool_choice"
  | "functions"
  | "function_call"
  | "reasoning"
  | "thinking"
  | "response_format"
  | "json_mode"
  | "logprobs"
  | "top_logprobs"
  | "structured_outputs"
  | "n";

// ---------------------------------------------------------------------------
// Pricing Types
// ---------------------------------------------------------------------------

/**
 * Per-modality pricing configuration (for image, audio, video inputs/outputs).
 */
export interface ModalityPricing {
  /** Cost per input token/unit */
  input?: number;
  /** Multiplier on input rate for cached inputs (0.1 = 10% of input cost) */
  cachedInputMultiplier?: number;
  /** Cost per output token/unit */
  output?: number;
}

/**
 * Pricing tier for a model endpoint.
 *
 * Pricing is always specified as cost per individual token (not per million).
 * Multiple tiers can be defined with different thresholds for context-dependent
 * pricing (e.g., higher rates above 128K tokens).
 *
 * @example
 * // Simple flat pricing: $3/1M input, $15/1M output
 * {
 *   threshold: 0,
 *   input: 0.000003,    // $3 / 1,000,000
 *   output: 0.000015,   // $15 / 1,000,000
 * }
 *
 * @example
 * // Tiered pricing with cache multipliers
 * [
 *   {
 *     threshold: 0,
 *     input: 0.000003,
 *     output: 0.000015,
 *     cacheMultipliers: {
 *       cachedInput: 0.1,  // Cache hits cost 10% of input
 *       write5m: 1.25,     // 5-min cache writes cost 125% of input
 *     },
 *   },
 *   {
 *     threshold: 128000,   // Above 128K context
 *     input: 0.000006,
 *     output: 0.00003,
 *   },
 * ]
 */
export interface ModelPricing {
  /** Context length threshold where this tier starts (0 = base tier) */
  threshold: number;
  /** Cost per input token */
  input: number;
  /** Cost per output token */
  output: number;
  /** Cache pricing multipliers (relative to input cost) */
  cacheMultipliers?: {
    /** Multiplier for cached input reads (e.g., 0.1 = 10% of input) */
    cachedInput: number;
    /** Multiplier for 5-minute cache writes */
    write5m?: number;
    /** Multiplier for 1-hour cache writes */
    write1h?: number;
  };
  /** Cost per hour for cache storage */
  cacheStoragePerHour?: number;
  /** Cost per thinking/reasoning token */
  thinking?: number;
  /** Fixed cost per request */
  request?: number;
  /** Per-modality pricing overrides */
  image?: ModalityPricing;
  audio?: ModalityPricing;
  video?: ModalityPricing;
  /** Cost per web search invocation */
  web_search?: number;
}

// ---------------------------------------------------------------------------
// Model Configuration
// ---------------------------------------------------------------------------

/**
 * Model definition containing specifications from the model author.
 *
 * @example
 * {
 *   name: "Claude Opus 4",
 *   author: "anthropic",
 *   description: "Most capable Claude model for complex tasks",
 *   contextLength: 200000,
 *   maxOutputTokens: 32000,
 *   created: "2025-05-14T00:00:00.000Z",
 *   modality: { inputs: ["text", "image"], outputs: ["text"] },
 *   tokenizer: "Claude",
 * }
 */
export interface ModelConfig {
  /** Human-readable model name */
  name: string;
  /** Author identifier (must match an AUTHORS entry) */
  author: AuthorName;
  /** Short description of the model's capabilities */
  description: string;
  /** Maximum context window in tokens */
  contextLength: number;
  /** Maximum output tokens per request */
  maxOutputTokens: number;
  /** ISO 8601 creation/release date */
  created: string;
  /** Supported input and output modalities */
  modality: Modality;
  /** Tokenizer family used by this model */
  tokenizer: Tokenizer;
  /** If this model pins to a specific version */
  pinnedVersionOfModel?: string;
}

// ---------------------------------------------------------------------------
// Plugin Types
// ---------------------------------------------------------------------------

export type PluginId = "web";

export interface WebSearchPlugin {
  id: "web";
  max_uses?: number;
  allowed_domains?: string[];
  blocked_domains?: string[];
}

export type Plugin = WebSearchPlugin;

// ---------------------------------------------------------------------------
// Body Mapping
// ---------------------------------------------------------------------------

export type BodyMappingType = "OPENAI" | "NO_MAPPING" | "RESPONSES";

// ---------------------------------------------------------------------------
// Endpoint Configuration
// ---------------------------------------------------------------------------

export interface RateLimits {
  rpm?: number;
  tpm?: number;
  tpd?: number;
}

/**
 * User-provided endpoint configuration for deployment-specific settings.
 */
export interface UserEndpointConfig {
  region?: string;
  location?: string;
  projectId?: string;
  baseUri?: string;
  deploymentName?: string;
  resourceName?: string;
  apiVersion?: string;
  crossRegion?: boolean;
  gatewayMapping?: BodyMappingType;
  modelName?: string;
  heliconeModelId?: string;
}

/**
 * Deployment-specific configuration within an endpoint.
 */
export interface EndpointConfig extends UserEndpointConfig {
  providerModelId?: string;
  pricing?: ModelPricing[];
  contextLength?: number;
  maxCompletionTokens?: number;
  ptbEnabled?: boolean;
  version?: string;
  rateLimits?: RateLimits;
  priority?: number;
}

/**
 * Configuration for a model-provider combination.
 *
 * This is the primary configuration unit in the registry. Each entry
 * represents a specific model available through a specific provider,
 * with its pricing, parameters, and deployment options.
 *
 * @example
 * {
 *   providerModelId: "claude-opus-4-20250514",
 *   provider: "anthropic",
 *   author: "anthropic",
 *   pricing: [{
 *     threshold: 0,
 *     input: 0.000015,
 *     output: 0.000075,
 *   }],
 *   contextLength: 200000,
 *   maxCompletionTokens: 32000,
 *   supportedParameters: ["max_tokens", "temperature", "tools", "stream"],
 *   ptbEnabled: true,
 *   endpointConfigs: { "*": {} },
 * }
 */
export interface ModelProviderConfig {
  /** The model ID as used by the provider's API */
  providerModelId: string;
  /** Provider key (must match a key in the providers registry) */
  provider: ModelProviderName;
  /** Author key (must match an AUTHORS entry) */
  author: AuthorName;
  /** Pricing tiers (sorted by threshold ascending) */
  pricing: ModelPricing[];
  /** Maximum context window in tokens */
  contextLength: number;
  /** Maximum completion tokens */
  maxCompletionTokens: number;
  /** OpenAI-compatible parameters this endpoint supports */
  supportedParameters: StandardParameter[];
  /** Plugins this endpoint supports */
  supportedPlugins?: PluginId[];
  /** Rate limits for this endpoint */
  rateLimits?: RateLimits;
  /** Deployment-specific configurations (key "*" = global default) */
  endpointConfigs: Record<string, EndpointConfig>;
  /** Whether pass-through billing is enabled */
  ptbEnabled: boolean;
  /** API version identifier */
  version?: string;
  /** Whether cross-region routing is supported */
  crossRegion?: boolean;
  /** Routing priority (lower = higher priority) */
  priority?: number;
  /** Model quantization level */
  quantization?: "fp4" | "fp8" | "fp16" | "bf16" | "int4";
  /** Response format used by this provider */
  responseFormat?: ResponseFormat;
  /** Whether this endpoint requires explicit user routing */
  requireExplicitRouting?: boolean;
  /** Alternative model IDs that resolve to this config */
  providerModelIdAliases?: string[];
  /** Parameters not supported (for OpenAI-compat providers that reject certain params) */
  unsupportedParameters?: StandardParameter[];
}

// ---------------------------------------------------------------------------
// Resolved Endpoint
// ---------------------------------------------------------------------------

/**
 * A fully resolved endpoint ready for request routing.
 * Created by merging ModelProviderConfig with deployment-specific
 * EndpointConfig settings.
 */
export interface Endpoint {
  modelConfig: ModelProviderConfig;
  userConfig: UserEndpointConfig;
  provider: ModelProviderName;
  author: AuthorName;
  providerModelId: string;
  supportedParameters: StandardParameter[];
  pricing: ModelPricing[];
  contextLength: number;
  maxCompletionTokens: number;
  ptbEnabled: boolean;
  version?: string;
  unsupportedParameters?: StandardParameter[];
  priority?: number;
}

// ---------------------------------------------------------------------------
// Auth Types
// ---------------------------------------------------------------------------

export interface AuthContext {
  apiKey?: string;
  secretKey?: string;
  orgId?: string;
  bodyMapping?: BodyMappingType;
  requestMethod?: string;
  requestUrl?: string;
  requestBody?: string;
}

export interface AuthResult {
  headers: Record<string, string>;
}

export interface RequestBodyContext {
  parsedBody: any;
  bodyMapping: BodyMappingType;
  toAnthropic: (body: any, providerModelId?: string) => any;
  toChatCompletions: (body: any) => any;
}

// ---------------------------------------------------------------------------
// Request Types
// ---------------------------------------------------------------------------

export interface RequestParams {
  isStreaming?: boolean;
  bodyMapping?: BodyMappingType;
  apiKey?: string;
}

export interface ModelSpec {
  modelName: string;
  provider?: ModelProviderName;
  customUid?: string;
  isOnline?: boolean;
}
