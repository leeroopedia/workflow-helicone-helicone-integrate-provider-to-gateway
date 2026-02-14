#!/usr/bin/env ts-node
/**
 * List Models Script
 *
 * Displays all registered models, their providers, and pricing information
 * in a human-readable table format.
 *
 * Usage:
 *   npx ts-node scripts/list-models.ts
 *   npx ts-node scripts/list-models.ts --provider example-provider
 *   npx ts-node scripts/list-models.ts --model example-model-pro
 *   npx ts-node scripts/list-models.ts --json
 */

import { registry } from "../src/registry/registry";

const args = process.argv.slice(2);
const filterProvider = args.includes("--provider")
  ? args[args.indexOf("--provider") + 1]
  : null;
const filterModel = args.includes("--model")
  ? args[args.indexOf("--model") + 1]
  : null;
const jsonOutput = args.includes("--json");

interface ModelRow {
  model: string;
  name: string;
  provider: string;
  providerModelId: string;
  inputPer1M: string;
  outputPer1M: string;
  context: string;
  maxOutput: string;
  ptb: string;
}

const rows: ModelRow[] = [];
const models = registry.getAllModelsWithIds();

for (const [modelId, modelConfig] of Object.entries(models)) {
  if (filterModel && modelId !== filterModel) continue;

  const configs = registry.getModelProviderConfigs(modelId);
  for (const config of configs) {
    if (filterProvider && config.provider !== filterProvider) continue;

    const baseTier = config.pricing[0];
    rows.push({
      model: modelId,
      name: modelConfig.name,
      provider: config.provider,
      providerModelId: config.providerModelId,
      inputPer1M: baseTier ? `$${(baseTier.input * 1_000_000).toFixed(2)}` : "N/A",
      outputPer1M: baseTier
        ? `$${(baseTier.output * 1_000_000).toFixed(2)}`
        : "N/A",
      context: `${(config.contextLength / 1000).toFixed(0)}K`,
      maxOutput: `${(config.maxCompletionTokens / 1000).toFixed(0)}K`,
      ptb: config.ptbEnabled ? "Yes" : "No",
    });
  }
}

if (jsonOutput) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  console.log("\n=== Registered Models ===\n");

  if (rows.length === 0) {
    console.log("  No models found matching the filter criteria.");
  } else {
    // Simple table output
    const header = [
      "Model".padEnd(30),
      "Provider".padEnd(20),
      "Provider Model ID".padEnd(25),
      "Input/1M".padEnd(10),
      "Output/1M".padEnd(10),
      "Context".padEnd(8),
      "PTB".padEnd(4),
    ].join(" | ");

    const separator = "-".repeat(header.length);

    console.log(header);
    console.log(separator);

    for (const row of rows) {
      console.log(
        [
          row.model.padEnd(30),
          row.provider.padEnd(20),
          row.providerModelId.padEnd(25),
          row.inputPer1M.padEnd(10),
          row.outputPer1M.padEnd(10),
          row.context.padEnd(8),
          row.ptb.padEnd(4),
        ].join(" | ")
      );
    }

    console.log(separator);
    console.log(`\n  Total: ${rows.length} endpoint(s)\n`);
  }
}
