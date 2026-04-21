# Project Summary: Figma Token Compliance Analyzer

## What Was Built

A complete Node.js tool that analyzes Figma design files for component token compliance. It identifies hardcoded values (stray values) that should be using design tokens, deduplicates issues intelligently, and provides actionable recommendations.

## Key Features Delivered

✅ **Stray Value Detection** - Find all hardcoded property values in components
✅ **Smart Deduplication** - Group related issues (e.g., 10 buttons with same problem = 1 issue)  
✅ **Primitive Component Detection** - Identify source components that, when fixed, solve everything downstream
✅ **Token Matching** - Match stray values against existing design tokens
✅ **Token Suggestions** - Recommend new tokens based on stray values (with smart naming)
✅ **Property Filtering** - Toggle property types on/off in reports without re-analyzing
✅ **Multiple Formats** - Export as CSV or JSON
✅ **Copilot-Friendly** - All scripts callable with simple CLI arguments
✅ **Two-Stage Analysis** - Analyze once (expensive), report many times (cheap)
✅ **Team-Wide Analysis** - Analyze all files in a team at once

## Project Structure

```
figRESTAPI/
├── config/
│   ├── .env                  ← You add your Figma PAT here
│   └── .env.example
├── src/
│   ├── core/
│   │   ├── figmaAPI.js       ← REST API wrapper
│   │   ├── analyzer.js       ← Find stray values
│   │   └── tokenMatcher.js   ← Match values to tokens
│   ├── scripts/
│   │   ├── analyzeFile.js    ← Analyze one file
│   │   ├── analyzeTeam.js    ← Analyze entire team
│   │   ├── generateReport.js ← Create filtered reports
│   │   └── syncTokens.js     ← Identify tokens to create
│   └── utils/
│       ├── deduplicator.js   ← Group & deduplicate issues
│       ├── reporter.js       ← Generate CSV/JSON
│       └── logger.js         ← Logging helpers
├── output/
│   ├── raw/                  ← Raw analysis JSON
│   └── reports/              ← CSV and JSON reports
├── README.md                 ← Full documentation
├── QUICKSTART.md            ← Get started in 5 minutes
├── ARCHITECTURE.md          ← How everything works
├── EXAMPLES.md              ← Real-world examples
└── package.json             ← Dependencies
```

## How to Use (Quick Version)

### 1. Setup (one time)
```bash
cd figRESTAPI
npm install
cp config/.env.example config/.env
# Add your Figma PAT to config/.env
```

### 2. Analyze a File
```bash
node src/scripts/analyzeFile.js --fileKey=YOUR_FILE_KEY --report
```

### 3. Generate a Report
```bash
node src/scripts/generateReport.js --fileKey=YOUR_FILE_KEY --format=csv
```

### 4. Find Tokens to Create
```bash
node src/scripts/syncTokens.js --fileKey=YOUR_FILE_KEY
```

## Documentation

| Document | Purpose |
|----------|---------|
| **QUICKSTART.md** | Get started in 5 minutes |
| **README.md** | Full feature documentation |
| **ARCHITECTURE.md** | Deep dive into how it works |
| **EXAMPLES.md** | Real-world usage examples |

## How It Works: The Flow

```
1. User provides Figma PAT and file key
            ↓
2. Script fetches file & variables from Figma API
            ↓
3. Analyzer scans components for stray values
            ↓
4. Deduplicator groups related issues + detects primitives
            ↓
5. Save to output/raw/{fileKey}.json
            ↓
6. User runs generateReport to create filtered CSV/JSON
            ↓
7. Reports ready in output/reports/
```

## Key Concepts

### Stray Value
A hardcoded property value in a component that isn't bound to a design token/variable.
- ❌ paddingTop: 16px (hardcoded)
- ✅ paddingTop: var(spacing-md) (token)

### Primitive Component
A base utility component in your design system (e.g., Button, Input, Badge).
When a primitive component has a stray value, fixing it solves the issue everywhere that component is used.

### Deduplication
Grouping identical issues across multiple instances:
- 10 Button instances all have padding stray value "16"
- Instead of 10 separate issues → 1 issue with frequency=10
- Smart detection shows: "Fix Button component to resolve 10 instances"

### Two-Stage Analysis
- **Stage 1 (Analyze)**: Fetch from Figma API, analyze, save JSON ← Expensive
- **Stage 2 (Report)**: Read JSON, apply filters, generate CSV/JSON ← Cheap
- Allows users to generate multiple reports with different filters instantly

## CLI Commands Reference

```bash
# Single file analysis
node src/scripts/analyzeFile.js --fileKey=ABC123 --report

# Generate CSV report
node src/scripts/generateReport.js --fileKey=ABC123 --format=csv

# Generate JSON report
node src/scripts/generateReport.js --fileKey=ABC123 --format=json

# Filter: exclude strokeWeight
node src/scripts/generateReport.js \
  --fileKey=ABC123 \
  --format=csv \
  --filters='{"includeProperties":{"strokeWeight":false}}'

# Find tokens to create
node src/scripts/syncTokens.js --fileKey=ABC123

# Analyze entire team (requires FIGMA_TEAM_ID)
node src/scripts/analyzeTeam.js --limit=50
```

## Properties Analyzed

The tool checks 19 different component properties:

**Colors:** fill, stroke  
**Sizing:** strokeWeight, opacity  
**Spacing:** padding, paddingLeft, paddingRight, paddingTop, paddingBottom, margin  
**Typography:** fontSize, lineHeight, letterSpacing, fontWeight  
**Layout:** x, y, rotation  

## Output Examples

### Raw Analysis (output/raw/{fileKey}.json)
```json
{
  "issues": [
    {
      "componentBaseName": "Button",
      "propertyType": "padding",
      "strayValue": "16",
      "frequency": 10,
      "suggestedTokenName": "spacing-16",
      "actionItem": "Fix padding in Button / Primary...",
      "instances": [ /* list of 10 components */ ]
    }
  ]
}
```

### CSV Report (output/reports/report-*.csv)
```csv
Issue ID,Component,Property Type,Stray Value,Frequency,Suggested Token,Action Item
ISS-1,Button,padding,16,10,spacing-16,Fix padding in Button / Primary...
ISS-2,Text,fontSize,14,8,fontSize-14,...
```

## Integration Points

### With Copilot (Claude Code)
Each script is independently callable and Copilot-friendly:
- No interactive prompts
- CLI arguments only
- Deterministic output
- Clear error messages

Example Copilot request:
> "Analyze my button components file and show me what tokens I should create"

Copilot automatically runs:
1. `analyzeFile.js` for the button file
2. `syncTokens.js` to identify token candidates
3. Presents results to you

### With Design System Workflows
- Export CSV reports to share with team
- Use JSON for programmatic processing
- Token suggestions map directly to Figma variable creation
- Re-run analysis after making changes to track progress

## What's Next

### For Basic Usage
1. Read QUICKSTART.md (5 min)
2. Run your first analysis
3. Generate a report

### For Understanding
1. Read README.md for complete feature guide
2. Review EXAMPLES.md to see sample outputs
3. Check ARCHITECTURE.md for technical details

### For Advanced Use
1. Create custom filters for your workflow
2. Integrate with your CI/CD pipeline
3. Use team-wide analysis to audit your entire design system

## Limitations & Future Work

### Current Limitations
- Component analysis is at a basic level (could traverse deeper)
- Token matching handles standard formats (hex, rgb, css units)
- Team analysis respects Figma API rate limits

### Future Enhancements
- [ ] Detect unused tokens
- [ ] Color contrast checking
- [ ] Interactive CLI for guided workflows
- [ ] HTML report generation with visualizations
- [ ] Bulk token creation via Figma API
- [ ] Webhook integration for continuous monitoring
- [ ] Performance optimizations for large teams

## Support & Troubleshooting

**Quick Troubleshooting:**
- "FIGMA_PAT not set" → Make sure you created `config/.env` and added your token
- "Invalid file key" → Get it from URL: `figma.com/design/ABC123/...` → `ABC123`
- "No stray values found" → Your components might already use tokens well!

For detailed troubleshooting, see README.md#troubleshooting

## Key Files to Know

| File | Purpose |
|------|---------|
| `config/.env` | Your Figma PAT goes here |
| `src/core/figmaAPI.js` | API communication |
| `src/core/analyzer.js` | Stray value detection |
| `src/utils/deduplicator.js` | Issue grouping logic |
| `src/scripts/*.js` | Entry points you'll run |
| `output/raw/*.json` | Raw analysis data |
| `output/reports/*.csv` | Human-readable reports |

## Summary

You now have a production-ready tool that:
- Analyzes Figma files for design token compliance ✅
- Groups issues intelligently ✅
- Identifies root causes (primitive components) ✅
- Suggests tokens to create ✅
- Integrates with Copilot workflows ✅
- Maintains organized output structure ✅

**Next step:** Follow QUICKSTART.md to run your first analysis!
