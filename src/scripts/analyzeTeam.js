#!/usr/bin/env node

import 'dotenv/config.js';
import { FigmaAPI } from '../core/figmaAPI.js';
import { ComponentAnalyzer } from '../core/analyzer.js';
import { Deduplicator } from '../utils/deduplicator.js';
import { Logger } from '../utils/logger.js';
import { resolve } from 'path';
import { mkdirSync, writeFileSync } from 'fs';

const PAT = process.env.FIGMA_PAT;
const TEAM_ID = process.env.FIGMA_TEAM_ID;

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {
    teamId: TEAM_ID,
    limit: 50,
  };

  args.forEach((arg) => {
    if (arg.startsWith('--teamId=')) {
      parsed.teamId = arg.split('=')[1];
    } else if (arg.startsWith('--limit=')) {
      parsed.limit = parseInt(arg.split('=')[1]);
    }
  });

  return parsed;
}

async function main() {
  const args = parseArgs();

  if (!PAT) {
    Logger.error('FIGMA_PAT not set in .env file');
    process.exit(1);
  }

  if (!args.teamId) {
    Logger.error('FIGMA_TEAM_ID not set in .env or --teamId argument not provided');
    process.exit(1);
  }

  Logger.section('Analyzing All Team Files');
  Logger.info(`Team ID: ${args.teamId}`);
  Logger.info(`File Limit: ${args.limit}`);

  try {
    const api = new FigmaAPI(PAT);

    Logger.info('Fetching team files...');
    const filesResponse = await api.getTeamFiles(args.teamId);

    const files = filesResponse.files.slice(0, args.limit);
    Logger.info(`Found ${files.length} files to analyze`);

    const allResults = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      Logger.info(`[${i + 1}/${files.length}] Analyzing ${file.name}...`);

      try {
        const fileData = await api.getFile(file.key);
        const variablesData = await api.getVariables(file.key);

        const analyzer = new ComponentAnalyzer(fileData, variablesData);
        const strayValues = analyzer.analyzeFile();

        const deduplicator = new Deduplicator(fileData);
        const dedupedIssues = deduplicator.deduplicate(strayValues);
        const reportIssues = deduplicator.generateIssueReport(dedupedIssues);

        allResults.push({
          fileKey: file.key,
          fileName: file.name,
          issueCount: reportIssues.length,
          instanceCount: reportIssues.reduce((sum, i) => sum + i.frequency, 0),
          issues: reportIssues,
        });

        Logger.success(`${file.name}: ${reportIssues.length} issues`);
      } catch (error) {
        Logger.warn(`Skipped ${file.name}: ${error.message}`);
      }
    }

    // Save aggregated results
    const outputDir = resolve('output/raw');
    mkdirSync(outputDir, { recursive: true });

    const timestamp = new Date().toISOString().split('T')[0];
    const outputPath = resolve(outputDir, `team-analysis-${timestamp}.json`);

    const outputData = {
      teamId: args.teamId,
      timestamp: new Date().toISOString(),
      filesAnalyzed: allResults.length,
      summary: {
        totalIssues: allResults.reduce((sum, r) => sum + r.issueCount, 0),
        totalInstances: allResults.reduce((sum, r) => sum + r.instanceCount, 0),
        filesWithIssues: allResults.filter((r) => r.issueCount > 0).length,
      },
      files: allResults,
    };

    writeFileSync(outputPath, JSON.stringify(outputData, null, 2));

    Logger.section('Team Analysis Complete');
    Logger.success(`Analyzed ${allResults.length} files`);
    Logger.success(`Total Issues: ${outputData.summary.totalIssues}`);
    Logger.success(`Total Instances: ${outputData.summary.totalInstances}`);
    console.log(`\n✓ Team analysis saved to ${outputPath}`);
  } catch (error) {
    Logger.error(`Team analysis failed: ${error.message}`);
    process.exit(1);
  }
}

main();
