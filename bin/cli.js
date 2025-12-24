#!/usr/bin/env node

import { Command } from 'commander';
import { OpenAPIMockGenerator } from '../lib/generator.js';
import fs from 'fs';
import path from 'path';

const program = new Command();

program
  .name('swagger-mock')
  .description('Generate mock data from OpenAPI/Swagger schema for model testing')
  .version('1.0.0');

program
  .argument('<schema>', 'Path to OpenAPI/Swagger schema file (JSON)')
  .argument('[output]', 'Output file path', 'mock-responses.json')
  .option('-m, --mode <mode>', 'Generation mode: models, routes, all', 'models')
  .option('-q, --quiet', 'Suppress sample output')
  .action((schema, output, options) => {
    const schemaPath = path.resolve(schema);
    const outputPath = path.resolve(output);
    
    console.log(`📖 Reading OpenAPI schema from: ${schemaPath}`);
    
    if (!fs.existsSync(schemaPath)) {
      console.error(`❌ Schema file not found: ${schemaPath}`);
      process.exit(1);
    }
    
    const generator = new OpenAPIMockGenerator(schemaPath);
    let result;
    
    switch (options.mode) {
      case 'routes':
        console.log(`🔄 Generating mock responses for all routes...`);
        result = generator.generateAllRouteMocks();
        console.log(`✅ Generated ${Object.keys(result).length} route mocks`);
        break;
      
      case 'all':
        console.log(`🔄 Generating mock responses for all models...`);
        const allModels = {};
        for (const [name, schema] of Object.entries(generator.definitions)) {
          generator.resolvedRefs.clear();
          const data = generator.generateFakeData(schema, 0, name);
          allModels[name] = {
            api_meta: generator.generateApiMeta(true),
            data
          };
        }
        result = allModels;
        console.log(`✅ Generated ${Object.keys(result).length} model mocks`);
        break;
      
      case 'models':
      default:
        console.log(`🔄 Generating mock responses for Response models...`);
        result = generator.generateAllResponseModelMocks();
        console.log(`✅ Generated ${Object.keys(result).length} response model mocks`);
        break;
    }
    
    // 寫入檔案
    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), 'utf-8');
    console.log(`📁 Output file: ${outputPath}`);
    
    // 顯示範例
    if (!options.quiet) {
      const sampleKeys = Object.keys(result).slice(0, 2);
      console.log(`\n📝 Sample output (${sampleKeys.length} of ${Object.keys(result).length}):`);
      for (const key of sampleKeys) {
        console.log(`\n--- ${key} ---`);
        const sample = JSON.stringify(result[key], null, 2);
        console.log(sample.substring(0, 600));
        if (sample.length > 600) console.log('...(truncated)');
      }
    }
  });

program.parse();
