# Figma Token Compliance Analyzer

Analyze your Figma design files to identify components with stray values (hardcoded values instead of using design tokens/variables). Get smart reports, deduplication of issues, and suggestions for new tokens to create.

## Features

- 🔍 **Detect Stray Values**: Find all hardcoded values in components that should be using tokens
- 🎯 **Smart Deduplication**: Group related issues (e.g., 10 buttons with the same padding problem = 1 issue)
- 🧠 **Source Component Detection**: Identify primitive components that, when fixed, resolve issues across all instances
- 💡 **Token Suggestions**: Suggest new tokens based on stray values with naming conventions
- 🔄 **Property Filtering**: Toggle property types in reports without re-analyzing
- 📊 **Multiple Formats**: Export reports as CSV or JSON
- 🤖 **Copilot-Friendly**: Each script is callable from Claude Code or any automation tool

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Your Figma PAT

Copy the example config and add your Personal Access Token:

```bash
cp config/.env.example config/.env
```

Edit `config/.env`:

```env
FIGMA_PAT=your_personal_access_token_here

# Optional: Team ID for analyzing multiple files
# FIGMA_TEAM_ID=team_id_here
```

**How to get your PAT:**
1. Go to [Figma Settings](https://www.figma.com/settings/account)
2. Scroll to Personal access tokens
3. Create a new token and copy it

## Usage

### Analyze a Single File

Analyze one Figma file and save raw analysis data:

```bash
node src/scripts/analyzeFile.js --fileKey=YOUR_FILE_KEY --report
```

**Parameters:**
- `--fileKey=` (required): Figma file key (from the URL: `figma.com/design/ABC123/...` → `ABC123`)
- `--report` (optional): Display summary in console

**Output:**
- Saves to `output/raw/{fileKey}.json` with all issues and metadata

### Generate Report

Create a filtered report from raw analysis data:

```bash
node src/scripts/generateReport.js --fileKey=YOUR_FILE_KEY --format=csv
```

**Parameters:**
- `--fileKey=` (required): Same file key as analysis
- `--format=` (optional): `csv` or `json` (default: `csv`)
- `--filters=` (optional): JSON filters object

**Example with filters** (toggle off property types):

```bash
node src/scripts/generateReport.js \
  --fileKey=ABC123 \
  --format=csv \
  --filters='{"includeProperties":{"strokeWeight":false,"fill":true}}'
```

**Output:**
- Saves to `output/reports/report-{fileKey}-{date}.{csv|json}`

### Identify Tokens to Create

Find stray values that should become new design tokens:

```bash
node src/scripts/syncTokens.js --fileKey=YOUR_FILE_KEY --minFrequency=2
```

**Parameters:**
- `--fileKey=` (required): File key
- `--minFrequency=` (optional): Only suggest tokens used 2+ times (default: 2)

**Output:**
- Saves to `output/reports/token-sync-{fileKey}-{date}.json`
- Lists tokens ranked by frequency
- Includes which components use each stray value

### Analyze Entire Team

Analyze all files in your Figma team (requires `FIGMA_TEAM_ID` in `.env`):

```bash
node src/scripts/analyzeTeam.js --limit=50
```

**Parameters:**
- `--teamId=` (optional): Override team ID from `.env`
- `--limit=` (optional): Max files to analyze (default: 50)

**Output:**
- Saves to `output/raw/team-analysis-{date}.json`
- Aggregated issues across all files

## Understanding the Reports

### Example: Smart Deduplication

**Scenario:** You have a Button component in your design system. It's used 10 times in a design file, and all 10 instances have padding hardcoded to `16px` instead of using a token.

**Without Smart Detection:**
```
Issue: paddingTop stray value "16px" appears 10 times
Instances: Button [instance1], Button [instance2], ... Button [instance10]
```

**With Smart Detection (this tool):**
```
Action: Fix paddingTop in Button / Primary component to resolve 10 instances
Where: Components / Utilities page
Why: All 10 instances use the same primitive component
```

### CSV Report Columns

| Column | Meaning |
|--------|---------|
| Issue ID | Unique identifier for this issue |
| Component | Component where issue appears |
| Property Type | Which property (fill, stroke, padding, etc) |
| Stray Value | The hardcoded value found |
| Frequency | How many instances have this exact issue |
| Matched Token | Existing token that matches this value (if any) |
| Suggested Token | Name for a new token to create |
| Action Item | What to fix and where |
| Instance Count | Total component instances affected |

### JSON Report Structure

```json
{
  "summary": {
    "totalIssues": 15,
    "totalInstances": 42,
    "propertyBreakdown": {
      "fill": { "count": 5, "instances": 18 },
      "padding": { "count": 10, "instances": 24 }
    }
  },
  "issues": [
    {
      "id": "ISS-1",
      "componentBaseName": "Button",
      "propertyType": "padding",
      "strayValue": "16",
      "frequency": 10,
      "matchedToken": null,
      "suggestedTokenName": "spacing-16",
      "actionItem": "Fix padding in Button component on Components page..."
    }
  ]
}
```

## Using with Copilot (Claude Code)

Each script is designed to be called from Claude Code. Example workflow:

```
You (to Copilot): 
"Analyze my Figma file ABC123 and generate a report"

Copilot runs:
1. node src/scripts/analyzeFile.js --fileKey=ABC123
2. node src/scripts/generateReport.js --fileKey=ABC123 --format=csv
3. Files saved to output/reports/
```

**Why Copilot-friendly:**
- No interactive prompts
- Clear CLI arguments
- Deterministic output
- Structured JSON/CSV output
- Each script is independent

## Output Folder Structure

```
output/
├── raw/
│   ├── ABC123.json              # Raw analysis (all stray values)
│   └── team-analysis-2024-04-21.json
├── reports/
│   ├── report-ABC123-2024-04-21.csv
│   ├── report-ABC123-2024-04-21.json
│   └── token-sync-ABC123-2024-04-21.json
└── cache/
    └── (future: file metadata cache)
```

## Property Types Analyzed

- **Colors**: `fill`, `stroke`
- **Sizing**: `strokeWeight`, `opacity`
- **Spacing**: `padding`, `paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`, `margin`
- **Typography**: `fontSize`, `lineHeight`, `letterSpacing`, `fontWeight`
- **Layout**: `x`, `y`, `rotation`

## Token Naming Conventions

The tool suggests token names using this pattern: `{category}-{value}`

Examples:
- `spacing-16` for padding/margin value 16px
- `color-ff5733` for hex color #FF5733
- `fontSize-14` for 14px font size
- `strokeWidth-2` for 2px stroke

**You can rename these in the report before creating tokens in Figma.**

## Troubleshooting

### "FIGMA_PAT not set in .env file"
- Make sure you created `config/.env` (not just `.env.example`)
- Make sure you added your token to it

### "Figma API error [401]"
- Your PAT might be invalid or expired
- Generate a new one in [Figma Settings](https://www.figma.com/settings/account)

### "Missing --fileKey argument"
- File key is required
- Get it from the URL: `figma.com/design/ABC123/FileName` → `ABC123`

### No stray values found
- Your components might already be using tokens well
- Check that the components have properties that aren't bound to variables
- Make sure variables exist in the file

## Advanced: Custom Filters

Create a filter file and apply it:

```bash
# filters.json
{
  "includeProperties": {
    "fill": true,
    "stroke": false,
    "strokeWeight": false,
    "padding": true
  },
  "minFrequency": 3,
  "onlyUnmatched": false
}

# Use it:
node src/scripts/generateReport.js --fileKey=ABC123 --filters=@filters.json
```

## Architecture

```
src/
├── core/
│   ├── figmaAPI.js       # REST API wrapper
│   ├── analyzer.js       # Component analysis engine
│   └── tokenMatcher.js   # Value-to-token matching
├── utils/
│   ├── deduplicator.js   # Issue grouping & smart detection
│   ├── reporter.js       # Report generation
│   └── logger.js         # Logging utilities
└── scripts/
    ├── analyzeFile.js    # Single file analysis
    ├── analyzeTeam.js    # Team-wide analysis
    ├── generateReport.js # Report generation with filters
    └── syncTokens.js     # Token creation recommendations
```

## Limitations

- Currently analyzes component properties at a basic level (would benefit from deeper node traversal)
- Token matching handles basic formats but custom token structures may not be detected
- Team analysis is paginated (respects Figma API rate limits)

## Future Enhancements

- [ ] Detect unused tokens
- [ ] Color contrast checking
- [ ] Figma API webhooks for continuous monitoring
- [ ] Bulk token creation via API
- [ ] Interactive CLI for guided analysis
- [ ] HTML report generation

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Verify your Figma PAT is valid
3. Check that file keys are correct
4. Review raw output in `output/raw/` for debugging

## License

MIT
