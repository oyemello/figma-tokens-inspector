import { stringify } from 'csv-stringify/sync';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

export class Reporter {
  static generateCSV(dedupedIssues, filters = {}) {
    const filtered = this.applyFilters(dedupedIssues, filters);

    const rows = [
      [
        'Issue ID',
        'Component',
        'Property Type',
        'Stray Value',
        'Frequency',
        'Matched Token',
        'Suggested Token',
        'Action Item',
        'Instance Count',
      ],
    ];

    filtered.forEach((issue, idx) => {
      rows.push([
        `ISS-${idx + 1}`,
        issue.componentBaseName,
        issue.propertyType,
        issue.strayValue,
        issue.frequency,
        issue.matchedToken ? issue.matchedToken.name : 'None',
        issue.suggestedTokenName,
        issue.actionItem,
        issue.instances.length,
      ]);
    });

    return stringify(rows);
  }

  static generateJSON(dedupedIssues, filters = {}) {
    const filtered = this.applyFilters(dedupedIssues, filters);

    return {
      summary: {
        totalIssues: filtered.length,
        totalInstances: filtered.reduce((sum, i) => sum + i.frequency, 0),
        propertyBreakdown: this.getPropertyBreakdown(filtered),
        filterApplied: filters,
      },
      issues: filtered.map((issue, idx) => ({
        id: `ISS-${idx + 1}`,
        ...issue,
      })),
    };
  }

  static applyFilters(dedupedIssues, filters = {}) {
    let filtered = dedupedIssues;

    // Filter by property type
    if (filters.includeProperties) {
      filtered = filtered.filter(
        (issue) => filters.includeProperties[issue.propertyType] !== false
      );
    }

    // Filter by minimum frequency
    if (filters.minFrequency) {
      filtered = filtered.filter((issue) => issue.frequency >= filters.minFrequency);
    }

    // Filter by matched token status
    if (filters.onlyUnmatched) {
      filtered = filtered.filter((issue) => !issue.matchedToken);
    }

    if (filters.onlyMatched) {
      filtered = filtered.filter((issue) => issue.matchedToken);
    }

    return filtered;
  }

  static getPropertyBreakdown(issues) {
    const breakdown = {};

    issues.forEach((issue) => {
      if (!breakdown[issue.propertyType]) {
        breakdown[issue.propertyType] = {
          count: 0,
          instances: 0,
        };
      }
      breakdown[issue.propertyType].count += 1;
      breakdown[issue.propertyType].instances += issue.frequency;
    });

    return breakdown;
  }

  static saveFile(content, filePath, format = 'json') {
    const dir = dirname(filePath);

    // Create directories if they don't exist
    mkdirSync(dir, { recursive: true });

    let data = content;
    if (format === 'json' && typeof content === 'object') {
      data = JSON.stringify(content, null, 2);
    }

    writeFileSync(filePath, data, 'utf-8');

    return filePath;
  }

  static formatConsoleOutput(dedupedIssues, filters = {}) {
    const filtered = this.applyFilters(dedupedIssues, filters);

    console.log('\n📊 Figma Token Compliance Report\n');
    console.log(`Total Issues Found: ${filtered.length}`);
    console.log(
      `Total Instances Affected: ${filtered.reduce((sum, i) => sum + i.frequency, 0)}`
    );
    console.log('\n─────────────────────────────────────\n');

    filtered.slice(0, 10).forEach((issue, idx) => {
      console.log(`${idx + 1}. ${issue.actionItem}`);
      console.log(`   Property: ${issue.propertyType}`);
      console.log(`   Stray Value: ${issue.strayValue}`);
      if (issue.matchedToken) {
        console.log(`   ✓ Existing Token: ${issue.matchedToken.name}`);
      } else {
        console.log(`   ○ Suggested Token: ${issue.suggestedTokenName}`);
      }
      console.log();
    });

    if (filtered.length > 10) {
      console.log(`... and ${filtered.length - 10} more issues\n`);
    }
  }
}
