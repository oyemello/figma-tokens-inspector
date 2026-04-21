#!/usr/bin/env node

import 'dotenv/config.js';
import { FigmaAPI } from '../core/figmaAPI.js';
import { ComponentAnalyzer } from '../core/analyzer.js';
import { Deduplicator } from '../utils/deduplicator.js';
import { Reporter } from '../utils/reporter.js';
import { Logger } from '../utils/logger.js';
import { resolve } from 'path';
import { mkdirSync, writeFileSync } from 'fs';

const PAT = process.env.FIGMA_PAT;

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {
    fileKey: null,
    output: 'json',
    showReport: false,
    pageName: null,
    nodeId: null,
    chunked: false,
    chunkSize: 1,
  };

  args.forEach((arg) => {
    if (arg.startsWith('--fileKey=')) {
      parsed.fileKey = arg.split('=')[1];
    } else if (arg.startsWith('--output=')) {
      parsed.output = arg.split('=')[1];
    } else if (arg.startsWith('--pageName=')) {
      parsed.pageName = arg.split('=')[1];
    } else if (arg.startsWith('--nodeId=')) {
      parsed.nodeId = arg.split('=')[1];
    } else if (arg.startsWith('--chunkSize=')) {
      parsed.chunkSize = parseInt(arg.split('=')[1], 10);
    } else if (arg === '--report') {
      parsed.showReport = true;
    } else if (arg === '--chunked') {
      parsed.chunked = true;
    }
  });

  return parsed;
}

async function resolvePageToNodeId(api, fileKey, pageName) {
  Logger.info(`Resolving page "${pageName}" to ID...`);
  const data = await api.getFile(fileKey, { depth: 1 });
  const page = data.document.children.find(
    (child) => child.name.toLowerCase() === pageName.toLowerCase()
  );

  if (!page) {
    throw new Error(`Page "${pageName}" not found in file.`);
  }

  return page.id;
}

function collectNodeIds(node, ids = []) {
  ids.push(node.id);
  if (node.children) {
    node.children.forEach((child) => collectNodeIds(child, ids));
  }
  return ids;
}

async function main() {
  const args = parseArgs();

  if (!PAT) {
    Logger.error('FIGMA_PAT not set in .env file');
    process.exit(1);
  }

  if (!args.fileKey) {
    Logger.error('Missing --fileKey=<fileKey> argument');
    process.exit(1);
  }

  Logger.section('Analyzing Figma File');
  Logger.info(`File Key: ${args.fileKey}`);

  try {
    const api = new FigmaAPI(PAT);
    let targetNodeId = args.nodeId;

    if (args.pageName) {
      targetNodeId = await resolvePageToNodeId(api, args.fileKey, args.pageName);
      Logger.success(`Resolved "${args.pageName}" to ${targetNodeId}`);
    }

    let variablesData = { variables: {} };
    try {
      Logger.info('Fetching variables...');
      variablesData = await api.getVariables(args.fileKey);
    } catch (varError) {
      Logger.warn(`Could not fetch variables: ${varError.message}`);
      Logger.warn('Continuing without token matching...');
    }

    let strayValues = [];
    let fileData;

    if (args.chunked && targetNodeId) {
      Logger.info(`Performing chunked analysis for node ${targetNodeId}...`);
      // 1. Get the structure of the target node to find all children
      const structure = await api.getFile(args.fileKey, { ids: targetNodeId, depth: 10 });
      
      // Collect all node IDs in the subtree to analyze them
      // This ensures we catch instances, frames, and other nodes on the page
      const targetSubtree = structure.document.children.find(child => child.id === targetNodeId) || structure.document;
      const allNodeIds = collectNodeIds(targetSubtree);
      
      Logger.info(`Found ${allNodeIds.length} nodes to analyze in chunks of ${args.chunkSize}`);
      
      fileData = { components: structure.components, nodes: {} };
      
      for (let i = 0; i < allNodeIds.length; i += args.chunkSize) {
        const chunk = allNodeIds.slice(i, i + args.chunkSize);
        Logger.info(`Processing chunk ${Math.floor(i / args.chunkSize) + 1}/${Math.ceil(allNodeIds.length / args.chunkSize)}: ${chunk.join(', ')}`);
        
        try {
          const chunkData = await api.getNodes(args.fileKey, chunk.join(','));
          // Update fileData.nodes with chunk data
          fileData.nodes = { ...fileData.nodes, ...chunkData.nodes };
          
          const analyzer = new ComponentAnalyzer(chunkData, variablesData);
          strayValues = [...strayValues, ...analyzer.analyzeFile()];
        } catch (chunkError) {
          Logger.error(`Failed to process chunk: ${chunkError.message}`);
        }
      }
    } else {
      if (targetNodeId) {
        Logger.info(`Fetching data for target node ${targetNodeId}...`);
        // We still need the full file for component metadata, but we'll fetch node details separately
        const fileStructure = await api.getFile(args.fileKey, { ids: targetNodeId, depth: 1 });
        const nodeDetails = await api.getNodes(args.fileKey, targetNodeId);
        
        fileData = { 
          ...fileStructure,
          nodes: nodeDetails.nodes 
        };
      } else {
        Logger.info('Fetching full file data (this may be slow)...');
        fileData = await api.getFile(args.fileKey);
      }

      Logger.info('Analyzing components for stray values...');
      const analyzer = new ComponentAnalyzer(fileData, variablesData);
      strayValues = analyzer.analyzeFile();
    }

    Logger.info(`Found ${strayValues.length} total stray values`);

    Logger.info('Deduplicating issues...');
    const deduplicator = new Deduplicator(fileData);
    const dedupedIssues = deduplicator.deduplicate(strayValues);
    const reportIssues = deduplicator.generateIssueReport(dedupedIssues);

    Logger.success(`Consolidated to ${reportIssues.length} unique issues`);

    // Save raw analysis
    const outputDir = resolve('output/raw');
    mkdirSync(outputDir, { recursive: true });

    const outputData = {
      fileKey: args.fileKey,
      timestamp: new Date().toISOString(),
      summary: {
        totalStrayValues: strayValues.length,
        uniqueIssues: reportIssues.length,
        totalInstances: reportIssues.reduce((sum, i) => sum + i.frequency, 0),
      },
      issues: reportIssues,
    };

    const outputPath = resolve(outputDir, `${args.fileKey}.json`);
    writeFileSync(outputPath, JSON.stringify(outputData, null, 2));

    Logger.success(`Analysis saved to ${outputPath}`);

    if (args.showReport) {
      Reporter.formatConsoleOutput(reportIssues);
    }

    console.log(`\n✓ Analysis complete: ${outputPath}`);
  } catch (error) {
    Logger.error(`Analysis failed: ${error.message}`);
    process.exit(1);
  }
}

main();
