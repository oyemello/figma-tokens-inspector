#!/usr/bin/env node

import { readFileSync, mkdirSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { Reporter } from '../utils/reporter.js';
import { Logger } from '../utils/logger.js';

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {
    fileKey: null,
    minFrequency: 2,
  };

  args.forEach((arg) => {
    if (arg.startsWith('--fileKey=')) {
      parsed.fileKey = arg.split('=')[1];
    } else if (arg.startsWith('--minFrequency=')) {
      parsed.minFrequency = parseInt(arg.split('=')[1]);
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

  Logger.section('Token Sync Report');
  Logger.info(`File Key: ${args.fileKey}`);
  Logger.info(`Min Frequency Threshold: ${args.minFrequency}`);

  try {
    // Load raw analysis
    const analysisPath = resolve('output/raw', `${args.fileKey}.json`);
    const analysisData = JSON.parse(readFileSync(analysisPath, 'utf-8'));

    // Filter for unmatched tokens (stray values with no existing token)
    const unmatchedIssues = analysisData.issues.filter(
      (issue) => !issue.matchedToken && issue.frequency >= args.minFrequency
    );

    Logger.info(`Found ${unmatchedIssues.length} candidate tokens to create`);

    // Group by suggested token name
    const tokensByName = {};

    unmatchedIssues.forEach((issue) => {
      if (!tokensByName[issue.suggestedTokenName]) {
        tokensByName[issue.suggestedTokenName] = {
          suggestedName: issue.suggestedTokenName,
          value: issue.strayValue,
          propertyType: issue.propertyType,
          frequency: 0,
          usedIn: [],
        };
      }

      tokensByName[issue.suggestedTokenName].frequency += issue.frequency;
      tokensByName[issue.suggestedTokenName].usedIn.push(
        issue.componentBaseName
      );
    });

    const tokens = Object.values(tokensByName)
      .sort((a, b) => b.frequency - a.frequency);

    // Generate report
    const reportData = {
      fileKey: args.fileKey,
      timestamp: new Date().toISOString(),
      summary: {
        tokensToCreate: tokens.length,
        totalInstances: tokens.reduce((sum, t) => sum + t.frequency, 0),
      },
      suggestedTokens: tokens,
    };

    // Save JSON report
    const reportsDir = resolve('output/reports');
    mkdirSync(reportsDir, { recursive: true });

    const timestamp = new Date().toISOString().split('T')[0];
    const jsonPath = resolve(
      reportsDir,
      `token-sync-${args.fileKey}-${timestamp}.json`
    );

    writeFileSync(jsonPath, JSON.stringify(reportData, null, 2));

    Logger.success(`Token sync report saved to ${jsonPath}`);

    // Console output
    console.log('\n📋 Tokens to Create:\n');
    tokens.slice(0, 10).forEach((token, idx) => {
      console.log(`${idx + 1}. ${token.suggestedName}`);
      console.log(`   Value: ${token.value}`);
      console.log(`   Used in: ${token.usedIn.length} components`);
      console.log(`   Total Instances: ${token.frequency}\n`);
    });

    if (tokens.length > 10) {
      console.log(`... and ${tokens.length - 10} more\n`);
    }

    console.log(`✓ Token sync complete: ${jsonPath}`);
  } catch (error) {
    Logger.error(`Token sync failed: ${error.message}`);
    process.exit(1);
  }
}

main();
