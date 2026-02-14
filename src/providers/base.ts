/**
 * Base Provider Class
 *
 * Abstract class that all LLM provider integrations must extend.
 * Defines the interface for URL construction, authentication, and
 * request body building that the AI Gateway uses to communicate
 * with each provider's API.
 *
 * For OpenAI-compatible providers, only `buildUrl()` needs to be
 * overridden. For providers with non-standard APIs, override
 * `authenticate()` and `buildRequestBody()` as well.
 */

import type {
  Endpoint,
  AuthContext,
  AuthResult,
  RequestBodyContext,
  RequestParams,
  ModelProviderConfig,
  UserEndpointConfig,
  PluginId,
} from "../models/types";

export abstract class BaseProvider {
  /** Human-readable provider name for UI display */
  abstract readonly displayName: string;

  /** Base URL for the provider's API (e.g., "https://api.openai.com/") */
  abstract readonly baseUrl: string;

  /** Authentication method this provider requires */
  abstract readonly auth: "api-key" | "oauth" | "aws-signature" | "service_account";

  /** URLs to the provider's pricing documentation */
  abstract readonly pricingPages: string[];

  /** URLs to the provider's model listing pages */
  abstract readonly modelPages: string[];

  /** Plugins supported by this provider (e.g., web search) */
  readonly supportedPlugins: PluginId[] = [];

  /** Configuration fields required from the user (e.g., region, projectId) */
  readonly requiredConfig?: ReadonlyArray<keyof UserEndpointConfig>;

  /**
   * Build the full URL for an API request to this provider.
   *
   * @param endpoint - The resolved endpoint configuration
   * @param requestParams - Request-level parameters (streaming, body mapping)
   * @returns The full URL string to send the request to
   *
   * @example
   * // OpenAI-compatible provider
   * buildUrl(endpoint, requestParams) {
   *   return `${this.baseUrl}v1/chat/completions`;
   * }
   *
   * @example
   * // Provider with model in URL path
   * buildUrl(endpoint, requestParams) {
   *   return `${this.baseUrl}models/${endpoint.providerModelId}:generateContent`;
   * }
   */
  abstract buildUrl(endpoint: Endpoint, requestParams: RequestParams): string;

  /**
   * Build the provider-specific model ID from config and user settings.
   * Override for providers that construct model IDs from multiple fields
   * (e.g., Azure deployment names, Bedrock ARNs).
   *
   * @param modelProviderConfig - The model-provider configuration
   * @param userEndpointConfig - User-provided endpoint settings
   * @returns The model ID string to use in requests
   */
  buildModelId(
    modelProviderConfig: ModelProviderConfig,
    userEndpointConfig: UserEndpointConfig
  ): string {
    return modelProviderConfig.providerModelId;
  }

  /**
   * Build authentication headers for a request.
   * Default implementation uses Bearer token auth.
   * Override for AWS Signature, OAuth, or service account auth.
   *
   * @param authContext - Authentication credentials and context
   * @param endpoint - The target endpoint
   * @param cacheProvider - Optional cache for auth tokens
   * @returns Headers object with authentication credentials
   *
   * @example
   * // Custom header-based auth
   * authenticate(authContext, endpoint) {
   *   return {
   *     headers: {
   *       "X-API-Key": authContext.apiKey || "",
   *     },
   *   };
   * }
   */
  authenticate(
    authContext: AuthContext,
    endpoint: Endpoint
  ): AuthResult | Promise<AuthResult> {
    return {
      headers: {
        Authorization: `Bearer ${authContext.apiKey || ""}`,
      },
    };
  }

  /**
   * Build the request body to send to the provider.
   * Default implementation sets the model field and passes through
   * the rest of the body. Override for providers that require
   * different body formats.
   *
   * @param endpoint - The target endpoint
   * @param context - Request body context with parsing utilities
   * @returns JSON string of the request body
   */
  buildRequestBody(
    endpoint: Endpoint,
    context: RequestBodyContext
  ): string | Promise<string> {
    let updatedBody = context.parsedBody;
    if (context.bodyMapping === "RESPONSES") {
      updatedBody = context.toChatCompletions(updatedBody);
    }

    return JSON.stringify({
      ...updatedBody,
      model: endpoint.providerModelId,
    });
  }

  /**
   * Build a human-readable error message from a failed provider response.
   *
   * @param response - The HTTP response from the provider
   * @returns Object with error message and optional details
   */
  async buildErrorMessage(response: Response): Promise<{
    message: string;
    details?: any;
  }> {
    try {
      const respJson = (await response.json()) as any;
      if (respJson.error?.message) {
        return { message: respJson.error.message };
      }
      return { message: `Request failed with status ${response.status}` };
    } catch (error) {
      return { message: `Request failed with status ${response.status}` };
    }
  }
}
