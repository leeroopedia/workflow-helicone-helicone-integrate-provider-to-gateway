/**
 * Example Provider Implementation
 *
 * Demonstrates how to create a provider class for an OpenAI-compatible API.
 * This is the simplest possible provider — it only needs to define metadata
 * and a `buildUrl()` method. The base class handles authentication (Bearer token)
 * and request body building.
 *
 * Use this as a template for adding new providers. For providers with
 * non-standard APIs, see the comments for methods to override.
 */

import { BaseProvider } from "./base";
import type { Endpoint, RequestParams } from "../models/types";

export class ExampleProvider extends BaseProvider {
  readonly displayName = "Example Provider";
  readonly baseUrl = "https://api.example-provider.com/";
  readonly auth = "api-key" as const;

  readonly pricingPages = [
    "https://example-provider.com/pricing",
  ];

  readonly modelPages = [
    "https://docs.example-provider.com/models",
  ];

  buildUrl(endpoint: Endpoint, requestParams: RequestParams): string {
    return `${this.baseUrl}v1/chat/completions`;
  }

  // --- Optional overrides for non-standard providers ---

  // Override for custom authentication (e.g., AWS Signature, custom headers):
  //
  // authenticate(authContext: AuthContext, endpoint: Endpoint): AuthResult {
  //   return {
  //     headers: {
  //       "X-Custom-Auth": authContext.apiKey || "",
  //     },
  //   };
  // }

  // Override for non-OpenAI request body formats:
  //
  // buildRequestBody(endpoint: Endpoint, context: RequestBodyContext): string {
  //   const body = context.parsedBody;
  //   return JSON.stringify({
  //     prompt: body.messages,
  //     parameters: {
  //       temperature: body.temperature,
  //       max_tokens: body.max_tokens,
  //     },
  //   });
  // }

  // Override for model-in-URL patterns (e.g., Google Gemini):
  //
  // buildUrl(endpoint: Endpoint, requestParams: RequestParams): string {
  //   return `${this.baseUrl}models/${endpoint.providerModelId}:generateContent`;
  // }
}
