/**
 * Web Dashboard Provider Metadata
 *
 * Static configuration for the web frontend's provider selection UI.
 * Each entry defines how a provider appears in the dashboard:
 * display name, logo, description, API key configuration, and sort order.
 *
 * To add a new provider to the dashboard:
 * 1. Add a logo asset to the web public assets directory
 * 2. Add an entry to this array with all required fields
 * 3. Set relevanceScore to control display ordering (higher = more prominent)
 */

export interface Provider {
  /** Provider key matching the backend provider registry */
  id: string;
  /** Display name shown in the UI */
  name: string;
  /** Path to the provider's logo asset */
  logoUrl: string;
  /** Short description shown under the provider name */
  description: string;
  /** Link to Helicone integration docs for this provider */
  docsUrl: string;
  /** Label for the API key input field */
  apiKeyLabel: string;
  /** Placeholder text for the API key input */
  apiKeyPlaceholder: string;
  /** Sort priority (100 = most prominent, 1 = least) */
  relevanceScore: number;
  /** Authentication method if not standard API key */
  auth?: "service_account";
  /** Whether the user can configure multiple keys */
  multipleAllowed?: boolean;
  /** Whether this provider is visible to all users */
  publiclyVisible?: boolean;
}

/**
 * All providers available in the web dashboard.
 * Sorted by relevanceScore when displayed.
 */
export const providers: Provider[] = [
  {
    id: "openai",
    name: "OpenAI",
    logoUrl: "/assets/home/providers/openai.webp",
    description: "Configure your OpenAI API keys for GPT-4, GPT-4o, and more",
    docsUrl: "https://docs.helicone.ai/getting-started/integration-methods",
    apiKeyLabel: "OpenAI API Key",
    apiKeyPlaceholder: "sk-...",
    relevanceScore: 100,
  },
  {
    id: "anthropic",
    name: "Anthropic",
    logoUrl: "/assets/home/providers/anthropic.webp",
    description:
      "Configure your Anthropic API keys for Claude Opus, Sonnet, and Haiku",
    docsUrl: "https://docs.helicone.ai/getting-started/integration-methods",
    apiKeyLabel: "Anthropic API Key",
    apiKeyPlaceholder: "sk-ant-...",
    relevanceScore: 95,
  },
  {
    id: "google-ai-studio",
    name: "Google AI Studio",
    logoUrl: "/assets/home/providers/google.webp",
    description:
      "Configure your Google AI Studio keys for Gemini models",
    docsUrl: "https://docs.helicone.ai/getting-started/integration-methods",
    apiKeyLabel: "Google AI Studio API Key",
    apiKeyPlaceholder: "AIza...",
    relevanceScore: 85,
  },

  // -------------------------------------------------------------------------
  // Example: Adding a new provider to the dashboard
  // -------------------------------------------------------------------------
  {
    id: "example-provider",
    name: "Example Provider",
    logoUrl: "/assets/home/providers/example-provider.webp",
    description:
      "Configure your Example Provider API keys for Example Model Standard and Pro",
    docsUrl: "https://docs.helicone.ai/getting-started/integration-methods",
    apiKeyLabel: "Example Provider API Key",
    apiKeyPlaceholder: "ep-...",
    relevanceScore: 40,
  },
];
