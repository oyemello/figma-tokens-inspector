#!/usr/bin/env node

import { readFileSync, mkdirSync } from 'fs';
import { resolve } from 'path';
import { Reporter } from '../utils/reporter.js';
import { Logger } from '../utils/logger.js';

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {
    fileKey: null,
    format: 'csv',
    filters: {},
  };

  args.forEach((arg) => {
    if (arg.startsWith('--fileKey=')) {
      parsed.fileKey = arg.split('=')[1];
    } else if (arg.startsWith('--format=')) {
      parsed.format = arg.split('=')[1];
    } else if (arg.startsWith('--filters=')) {
      try {
        parsed.filters = JSON.parse(arg.split('=')[1]);
      } catch (e) {
        Logger.error('Invalid filters JSON');
        process.exit(1);
      }
    }
  });

  return parsed;
}

async function main() {
  const args = parseArgs();

  if (!args.fileKey) {
    Logger.error('Missing --fileKey=<fileKey> argument');
    process.exit(1);
  }

  Logger.section('Generating Report');
  Logger.info(`File Key: ${args.fileKey}`);
  Logger.info(`Format: ${args.format}`);

  try {
    // Load raw analysis
    const analysisPath = resolve('output/raw', `${args.fileKey}.json`);
    const analysisData = JSON.parse(readFileSync(analysisPath, 'utf-8'));

    Logger.info(`Loaded ${analysisData.issues.length} issues`);

    // Apply filters
    const filtered = Reporter.applyFilters(analysisData.issues, args.filters);
    Logger.info(`After filters: ${filtered.length} issues`);

    // Generate report
    let report;
    let extension;

    if (args.format === 'csv') {
      report = Reporter.generateCSV(filtered, args.filters);
      extension = 'csv';
    } else {
      report = Reporter.generateJSON(filtered, args.filters);
      extension = 'json';
    }

    // Save report
    const reportsDir = resolve('output/reports');
    mkdirSync(reportsDir, { recursive: true });

    const timestamp = new Date().toISOString().split('T')[0];
    const reportPath = resolve(reportsDir, `report-${args.fileKey}-${timestamp}.${extension}`);

    Reporter.saveFile(report, reportPath, args.format);

    Logger.success(`Report saved to ${reportPath}`);
    console.log(`\n✓ Report generated: ${reportPath}`);
  } catch (error) {
    Logger.error(`Report generation failed: ${error.message}`);
    process.exit(1);
  }
}

main();
