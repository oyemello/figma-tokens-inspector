# Quick Start Guide

Get up and running in 5 minutes.

## 1. Install Dependencies (1 min)

```bash
cd figRESTAPI
npm install
```

## 2. Get Your Figma PAT (2 min)

1. Go to [figma.com/settings/account](https://www.figma.com/settings/account)
2. Scroll to **Personal access tokens**
3. Click **Create a new token**
4. Copy the token

## 3. Configure (.env)

Copy the example and add your token:

```bash
cp config/.env.example config/.env
```

Edit `config/.env` and replace `your_personal_access_token_here` with your actual token.

## 4. Get Your File Key

Find a Figma file you want to analyze. In the URL:
```
figma.com/design/ABC123XYZ/MyDesignFile?node-id=...
                ^^^^^^^^
                This is your file key
```

## 5. Run Your First Analysis

```bash
node src/scripts/analyzeFile.js --fileKey=ABC123XYZ --report
```

You should see output like:

```
─────────────────────────────────────────────
  Analyzing Figma File
─────────────────────────────────────────────

ℹ️  File Key: ABC123XYZ
ℹ️  Fetching file data...
ℹ️  Fetching variables...
ℹ️  Analyzing components for stray values...
ℹ️  Found 42 stray values
ℹ️  Deduplicating issues...
✓ Consolidated to 15 unique issues
✓ Analysis saved to output/raw/ABC123XYZ.json

✓ Analysis complete: output/raw/ABC123XYZ.json
```

## 6. Generate Your First Report

```bash
node src/scripts/generateReport.js --fileKey=ABC123XYZ --format=csv
```

Open `output/reports/report-ABC123XYZ-[date].csv` in Excel or your spreadsheet tool.

## 7. (Optional) Find Tokens to Create

```bash
node src/scripts/syncTokens.js --fileKey=ABC123XYZ
```

This shows which stray values appear multiple times and should become tokens.

---

## Common Commands

```bash
# Analyze file and show report in console
node src/scripts/analyzeFile.js --fileKey=YOUR_KEY --report

# Generate CSV report
node src/scripts/generateReport.js --fileKey=YOUR_KEY --format=csv

# Generate JSON report
node src/scripts/generateReport.js --fileKey=YOUR_KEY --format=json

# Filter out specific property types (toggle off strokeWeight)
node src/scripts/generateReport.js \
  --fileKey=YOUR_KEY \
  --format=csv \
  --filters='{"includeProperties":{"strokeWeight":false}}'

# Find tokens to create
node src/scripts/syncTokens.js --fileKey=YOUR_KEY

# Analyze all team files
FIGMA_TEAM_ID=your_team_id node src/scripts/analyzeTeam.js
```

## What Files Get Created?

All outputs go to the `output/` folder:

```
output/
├── raw/
│   └── YOUR_FILE_KEY.json          ← Raw analysis data
└── reports/
    ├── report-YOUR_FILE_KEY-DATE.csv
    └── token-sync-YOUR_FILE_KEY-DATE.json
```

**RAW files**: Complete analysis with all stray values and metadata. Useful for Copilot/automation.

**REPORT files**: Filtered, human-readable reports. Use these to decide what to fix.

---

## Next Steps

- Read [README.md](./README.md) for full documentation
- Try different property filters in `generateReport.js`
- Run analysis on multiple files
- Share reports with your design team
- Create new tokens based on suggestions

---

## Troubleshooting

**"FIGMA_PAT not set"**
- Did you create `config/.env`? (Not just `.env.example`)
- Did you add your token to it?

**"Figma API error [401]"**
- Your PAT might be expired. Generate a new one.

**No stray values found**
- Your components might already use tokens well!
- Or the components might be at a nesting level we haven't traversed yet.

For full troubleshooting, see [README.md](./README.md#troubleshooting).
