/**
 * Author Metadata
 *
 * Provides summary information about this author for the registry.
 * The `modelCount` is derived automatically from the aggregated models.
 */

import type { AuthorMetadata } from "../../types";
import { exampleProviderModels } from "./index";

export const exampleProviderMetadata = {
  name: "Example Provider",
  slug: "example-provider",
  description: "Example LLM provider for demonstration purposes",
  website: "https://example-provider.com",
  apiUrl: "https://docs.example-provider.com/api",
  modelCount: Object.keys(exampleProviderModels).length,
  supported: true,
} satisfies AuthorMetadata;
