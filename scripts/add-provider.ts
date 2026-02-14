#!/usr/bin/env ts-node
/**
 * Add Provider Scaffold Script
 *
 * Generates the directory structure and boilerplate files for adding
 * a new LLM provider to the gateway. Creates:
 * - Provider class file
 * - Author directory with model and endpoint templates
 * - Metadata file
 * - Author index file
 *
 * Usage:
 *   npx ts-node scripts/add-provider.ts --name "my-provider" --display "My Provider"
 *   npx ts-node scripts/add-provider.ts --name "my-provider" --display "My Provider" --base-url "https://api.myprovider.com/"
 *   npx ts-node scripts/add-provider.ts --help
 */

import * as fs from "fs";
import * as path from "path";

interface ProviderConfig {
  name: string;
  displayName: string;
  baseUrl: string;
  auth: "api-key" | "oauth" | "aws-signature" | "service_account";
}

function parseArgs(): ProviderConfig {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
Usage: npx ts-node scripts/add-provider.ts [options]

Options:
  --name <name>         Provider key (lowercase, e.g., "my-provider")
  --display <name>      Display name (e.g., "My Provider")
  --base-url <url>      Base API URL (default: "https://api.<name>.com/")
  --auth <method>       Auth method: api-key, oauth, aws-signature, service_account
                        (default: "api-key")
  --help, -h            Show this help message

Example:
  npx ts-node scripts/add-provider.ts --name "cerebras" --display "Cerebras" \\
    --base-url "https://api.cerebras.ai/"
`);
    process.exit(0);
  }

  let name = "";
  let displayName = "";
  let baseUrl = "";
  let auth: ProviderConfig["auth"] = "api-key";

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--name":
        name = args[++i];
        break;
      case "--display":
        displayName = args[++i];
        break;
      case "--base-url":
        baseUrl = args[++i];
        break;
      case "--auth":
        auth = args[++i] as ProviderConfig["auth"];
        break;
    }
  }

  if (!name) {
    console.error("Error: --name is required");
    process.exit(1);
  }

  if (!displayName) {
    displayName = name
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  if (!baseUrl) {
    baseUrl = `https://api.${name}.com/`;
  }

  return { name, displayName, baseUrl, auth };
}

function toPascalCase(str: string): string {
  return str
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
}

function toCamelCase(str: string): string {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function generateProviderClass(config: ProviderConfig): string {
  const className = `${toPascalCase(config.name)}Provider`;
  return `/**
 * ${config.displayName} Provider
 *
 * Provider implementation for ${config.displayName}.
 * Extends BaseProvider with ${config.displayName}-specific configuration.
 */

import { BaseProvider } from "./base";
import type { Endpoint, RequestParams } from "../models/types";

export class ${className} extends BaseProvider {
  readonly displayName = "${config.displayName}";
  readonly baseUrl = "${config.baseUrl}";
  readonly auth = "${config.auth}" as const;

  readonly pricingPages = [
    "${config.baseUrl.replace("/api.", "/").replace(/\/$/, "")}/pricing",
  ];

  readonly modelPages = [
    "${config.baseUrl}docs/models",
  ];

  buildUrl(endpoint: Endpoint, requestParams: RequestParams): string {
    return \`\${this.baseUrl}v1/chat/completions\`;
  }
}
`;
}

function generateModelFile(config: ProviderConfig): string {
  const authorName = config.name.replace(/-/g, "");
  return `/**
 * ${config.displayName} Model Definitions
 *
 * Add models from ${config.displayName}'s API documentation here.
 * Use exact API model IDs as keys.
 */

import type { ModelConfig } from "../../../models/types";

export const models = {
  // TODO: Add models from ${config.displayName}
  // Example:
  // "${config.name}-model-1": {
  //   name: "${config.displayName} Model 1",
  //   author: "${authorName}",
  //   description: "Description of the model",
  //   contextLength: 128_000,
  //   maxOutputTokens: 8_192,
  //   created: "${new Date().toISOString().split("T")[0]}T00:00:00.000Z",
  //   modality: { inputs: ["text"], outputs: ["text"] },
  //   tokenizer: "GPT",
  // },
} satisfies Record<string, ModelConfig>;

export type ${toPascalCase(config.name)}ModelName = keyof typeof models;
`;
}

function generateEndpointsFile(config: ProviderConfig): string {
  return `/**
 * ${config.displayName} Endpoint Configurations
 *
 * Define pricing and deployment configs for each model-provider combination.
 * Pricing is per individual token (not per million).
 */

import type { ModelProviderConfig } from "../../../models/types";
import type { ModelProviderName } from "../../../providers";
import type { ${toPascalCase(config.name)}ModelName } from "./model";

export const endpoints = {
  // TODO: Add endpoint configurations
  // Example:
  // "${config.name}-model-1:${config.name}": {
  //   providerModelId: "${config.name}-model-1",
  //   provider: "${config.name}",
  //   author: "${config.name.replace(/-/g, "")}",
  //   pricing: [
  //     {
  //       threshold: 0,
  //       input: 0.000001,    // $1.00 per 1M tokens
  //       output: 0.000002,   // $2.00 per 1M tokens
  //     },
  //   ],
  //   contextLength: 128_000,
  //   maxCompletionTokens: 8_192,
  //   supportedParameters: ["max_tokens", "temperature", "stream", "tools"],
  //   ptbEnabled: true,
  //   endpointConfigs: { "*": {} },
  // },
} satisfies Partial<
  Record<\`\${${toPascalCase(config.name)}ModelName}:\${ModelProviderName}\`, ModelProviderConfig>
>;
`;
}

function generateMetadataFile(config: ProviderConfig): string {
  const varName = `${toCamelCase(config.name)}Metadata`;
  const modelsVar = `${toCamelCase(config.name)}Models`;
  return `/**
 * ${config.displayName} Author Metadata
 */

import type { AuthorMetadata } from "../../types";
import { ${modelsVar} } from "./index";

export const ${varName} = {
  name: "${config.displayName}",
  slug: "${config.name}",
  modelCount: Object.keys(${modelsVar}).length,
  supported: true,
} satisfies AuthorMetadata;
`;
}

function generateIndexFile(config: ProviderConfig): string {
  const modelsVar = `${toCamelCase(config.name)}Models`;
  const endpointsVar = `${toCamelCase(config.name)}EndpointConfig`;
  return `/**
 * ${config.displayName} Author Index
 *
 * Aggregates all model families from ${config.displayName}.
 */

import type { ModelConfig, ModelProviderConfig } from "../../types";

import { models as defaultModels } from "./default/model";
import { endpoints as defaultEndpoints } from "./default/endpoints";

export const ${modelsVar} = {
  ...defaultModels,
} satisfies Record<string, ModelConfig>;

export const ${endpointsVar} = {
  ...defaultEndpoints,
} satisfies Record<string, ModelProviderConfig>;
`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const config = parseArgs();
const rootDir = path.resolve(__dirname, "..");

console.log(`\nScaffolding provider: ${config.displayName} (${config.name})\n`);

// 1. Create provider class
const providerFile = path.join(
  rootDir,
  "src",
  "providers",
  `${config.name}.ts`
);
fs.writeFileSync(providerFile, generateProviderClass(config));
console.log(`  Created: src/providers/${config.name}.ts`);

// 2. Create author directory structure
const authorDir = path.join(
  rootDir,
  "src",
  "models",
  "authors",
  config.name,
  "default"
);
fs.mkdirSync(authorDir, { recursive: true });

const modelFile = path.join(authorDir, "model.ts");
fs.writeFileSync(modelFile, generateModelFile(config));
console.log(`  Created: src/models/authors/${config.name}/default/model.ts`);

const endpointsFile = path.join(authorDir, "endpoints.ts");
fs.writeFileSync(endpointsFile, generateEndpointsFile(config));
console.log(
  `  Created: src/models/authors/${config.name}/default/endpoints.ts`
);

// 3. Create metadata
const metadataFile = path.join(authorDir, "..", "metadata.ts");
fs.writeFileSync(metadataFile, generateMetadataFile(config));
console.log(`  Created: src/models/authors/${config.name}/metadata.ts`);

// 4. Create index
const indexFile = path.join(authorDir, "..", "index.ts");
fs.writeFileSync(indexFile, generateIndexFile(config));
console.log(`  Created: src/models/authors/${config.name}/index.ts`);

console.log(`
Next steps:
  1. Fill in model definitions in src/models/authors/${config.name}/default/model.ts
  2. Fill in endpoint configs in src/models/authors/${config.name}/default/endpoints.ts
  3. Import and add the provider to src/providers/index.ts
  4. Import and add models/endpoints to src/registry/registry.ts
  5. Add the provider to web/providers.ts for the dashboard
  6. Run: npx ts-node scripts/validate.ts
`);
