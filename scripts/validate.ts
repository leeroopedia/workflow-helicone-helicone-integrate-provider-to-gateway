#!/usr/bin/env ts-node
/**
 * Registry Validation Script
 *
 * Validates the model registry configuration by checking that:
 * - All models have valid configurations
 * - All endpoints have pricing
 * - All provider references are valid
 * - Index lookups work correctly
 *
 * Usage:
 *   npx ts-node scripts/validate.ts
 *   npx ts-node scripts/validate.ts --verbose
 */

import { registry } from "../src/registry/registry";
import { providers } from "../src/providers";

const verbose = process.argv.includes("--verbose");

let errors = 0;
let warnings = 0;

function logError(msg: string): void {
  console.error(`  ERROR: ${msg}`);
  errors++;
}

function logWarning(msg: string): void {
  console.warn(`  WARN:  ${msg}`);
  warnings++;
}

function logInfo(msg: string): void {
  if (verbose) {
    console.log(`  INFO:  ${msg}`);
  }
}

console.log("=== Helicone Gateway Provider Registry Validation ===\n");

// ---------------------------------------------------------------------------
// 1. Check models
// ---------------------------------------------------------------------------

console.log("[1/5] Checking model definitions...");

const modelIds = registry.getAllModelIds();
const models = registry.getAllModelsWithIds();

if (modelIds.length === 0) {
  logError("No models registered in the registry");
} else {
  console.log(`  Found ${modelIds.length} model(s)`);
}

for (const [id, config] of Object.entries(models)) {
  if (!config.name) logError(`Model "${id}" is missing a name`);
  if (!config.author) logError(`Model "${id}" is missing an author`);
  if (config.contextLength <= 0)
    logError(`Model "${id}" has invalid contextLength: ${config.contextLength}`);
  if (config.maxOutputTokens <= 0)
    logError(
      `Model "${id}" has invalid maxOutputTokens: ${config.maxOutputTokens}`
    );
  if (!config.modality.inputs.length)
    logError(`Model "${id}" has no input modalities`);
  if (!config.modality.outputs.length)
    logError(`Model "${id}" has no output modalities`);
  logInfo(`Model "${id}" (${config.name}) - OK`);
}

// ---------------------------------------------------------------------------
// 2. Check endpoints
// ---------------------------------------------------------------------------

console.log("\n[2/5] Checking endpoint configurations...");

let totalEndpoints = 0;
let ptbEndpoints = 0;

for (const modelId of modelIds) {
  const configs = registry.getModelProviderConfigs(modelId);
  if (configs.length === 0) {
    logWarning(`Model "${modelId}" has no endpoint configurations`);
    continue;
  }

  for (const config of configs) {
    totalEndpoints++;
    const key = `${modelId}:${config.provider}`;

    if (!config.providerModelId) {
      logError(`Endpoint "${key}" is missing providerModelId`);
    }

    if (config.pricing.length === 0) {
      logError(`Endpoint "${key}" has no pricing tiers`);
    }

    for (const tier of config.pricing) {
      if (tier.input < 0) logError(`Endpoint "${key}" has negative input price`);
      if (tier.output < 0)
        logError(`Endpoint "${key}" has negative output price`);
    }

    if (config.ptbEnabled) ptbEndpoints++;

    logInfo(`Endpoint "${key}" (${config.providerModelId}) - OK`);
  }
}

console.log(
  `  Found ${totalEndpoints} endpoint(s) (${ptbEndpoints} with PTB enabled)`
);

// ---------------------------------------------------------------------------
// 3. Check provider references
// ---------------------------------------------------------------------------

console.log("\n[3/5] Checking provider references...");

const providerNames = Object.keys(providers);
console.log(`  Found ${providerNames.length} registered provider(s)`);

for (const modelId of modelIds) {
  const modelProviders = registry.getModelProviders(modelId);
  for (const provider of modelProviders) {
    if (!(provider in providers)) {
      logError(
        `Model "${modelId}" references unknown provider "${provider}"`
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Check index lookups
// ---------------------------------------------------------------------------

console.log("\n[4/5] Checking index lookups...");

for (const modelId of modelIds) {
  const endpoints = registry.getEndpointsByModel(modelId);
  if (endpoints.length === 0) {
    logWarning(`getEndpointsByModel("${modelId}") returned empty`);
  }

  const modelProviders = registry.getModelProviders(modelId);
  for (const provider of modelProviders) {
    const config = registry.getModelProviderConfig(modelId, provider);
    if (!config) {
      logError(
        `getModelProviderConfig("${modelId}", "${provider}") returned null`
      );
    }
  }
}

console.log("  Index lookups verified");

// ---------------------------------------------------------------------------
// 5. Check provider model ID reverse lookups
// ---------------------------------------------------------------------------

console.log("\n[5/5] Checking reverse lookups...");

for (const modelId of modelIds) {
  const configs = registry.getModelProviderConfigs(modelId);
  for (const config of configs) {
    const result = registry.getModelProviderConfigByProviderModelId(
      config.providerModelId,
      config.provider
    );
    if (!result) {
      logError(
        `Reverse lookup failed for providerModelId "${config.providerModelId}" on "${config.provider}"`
      );
    }
  }
}

console.log("  Reverse lookups verified");

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

console.log("\n=== Validation Summary ===");
console.log(`  Models:    ${modelIds.length}`);
console.log(`  Endpoints: ${totalEndpoints}`);
console.log(`  Providers: ${providerNames.length}`);
console.log(`  Errors:    ${errors}`);
console.log(`  Warnings:  ${warnings}`);

if (errors > 0) {
  console.error(`\nValidation FAILED with ${errors} error(s).`);
  process.exit(1);
} else {
  console.log("\nValidation PASSED.");
  process.exit(0);
}
