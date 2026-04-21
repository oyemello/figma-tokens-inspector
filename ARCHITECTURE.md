# Project Architecture

This document explains how the Figma Token Compliance Analyzer is structured and how each part works together.

## High-Level Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ User runs: node src/scripts/analyzeFile.js --fileKey=ABC123    │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
                    ┌────────────────────────┐
                    │  FigmaAPI (REST)       │
                    │  - getFile()           │
                    │  - getVariables()      │
                    └────────────────────────┘
                                 │
                ┌────────────────┴────────────────┐
                ▼                                 ▼
        ┌──────────────────┐          ┌──────────────────┐
        │  File Data       │          │  Variables Data  │
        │  (components)    │          │  (design tokens) │
        └──────────────────┘          └──────────────────┘
                │                                 │
                └────────────────┬────────────────┘
                                 │
                                 ▼
                    ┌────────────────────────┐
                    │ ComponentAnalyzer      │
                    │ - Iterate components   │
                    │ - Find stray values    │
                    │ - Match to tokens      │
                    └────────────────────────┘
                                 │
                                 ▼
                    ┌────────────────────────┐
                    │ Deduplicator           │
                    │ - Group similar issues │
                    │ - Smart detection      │
                    │ - Identify primitives  │
                    └────────────────────────┘
                                 │
                                 ▼
                    ┌────────────────────────┐
                    │ Save to output/raw/    │
                    │ Complete JSON analysis │
                    └────────────────────────┘
```

## Core Components

### 1. **FigmaAPI** (`src/core/figmaAPI.js`)

The REST API wrapper. Handles all communication with Figma's servers.

**Key Methods:**
- `getFile(fileKey)` - Fetch file with all nodes and components
- `getVariables(fileKey)` - Fetch all design tokens/variables
- `getTeamFiles(teamId)` - List all files in a team
- `getFileComponents(fileKey)` - List published components

**Why it exists:**
- Centralized API handling
- Consistent error messages
- Authentication management
- Easy to test and mock

### 2. **ComponentAnalyzer** (`src/core/analyzer.js`)

Scans components and finds stray values (hardcoded properties).

**Process:**
1. Gets all component nodes from file
2. For each component, checks 19 property types:
   - Colors: `fill`, `stroke`
   - Spacing: `padding`, `padding*`, `margin`
   - Typography: `fontSize`, `lineHeight`, `fontWeight`, etc.
   - Other: `opacity`, `rotation`, `x`, `y`
3. For each property, checks if it's bound to a variable
4. If NOT bound → it's a stray value
5. Records the stray value with metadata

**Output:**
```js
{
  nodeId: "1:234",
  componentKey: "button-primary",
  propertyType: "paddingTop",
  strayValue: "16",
  matchedToken: null,  // Does a token already exist for this value?
  suggestedTokenName: "spacing-16"
}
```

### 3. **TokenMatcher** (`src/core/tokenMatcher.js`)

Matches stray values against existing design tokens.

**Handles:**
- Color normalization: `#FFF` = `#FFFFFF` = `rgb(255,255,255)`
- Number extraction: `16px` = `16` = `1rem` (just gets "16")
- Token suggestion naming: `spacing-16`, `color-ff5733`

**Why smart matching matters:**
- Designer might use `#FFF`, your token might be `#FFFFFF`
- Both should match

### 4. **Deduplicator** (`src/utils/deduplicator.js`)

Groups related issues together and identifies "primitive" components.

**Grouping Logic:**
```
10 Button instances with paddingTop stray value "16"
↓
All have same issue
↓
Group as 1 issue with frequency=10
```

**Primitive Detection:**
```
If Button component is found on "Components / Utilities" page
AND it has the same stray value
↓
Mark as "sourceComponent"
↓
Report says: "Fix Button on Components page to fix 10 instances"
```

### 5. **Reporter** (`src/utils/reporter.js`)

Generates CSV and JSON reports from analysis data.

**Capabilities:**
- Filter by property type: toggle `strokeWeight` off
- Filter by frequency: only show issues with 5+ instances
- Filter by token status: show only unmatched values
- Export to CSV with clear columns
- Export to JSON with full metadata

**Example Filter:**
```js
{
  includeProperties: {
    fill: true,
    strokeWeight: false,    // ← Turn off
    padding: true
  },
  minFrequency: 3           // Only show issues affecting 3+ instances
}
```

## Data Flow: From File to Report

### Step 1: Raw Analysis
**analyzeFile.js** creates `output/raw/ABC123.json`:
```json
{
  "fileKey": "ABC123",
  "timestamp": "2024-04-21T10:30:00Z",
  "summary": {
    "totalStrayValues": 47,
    "uniqueIssues": 15,
    "totalInstances": 62
  },
  "issues": [
    {
      "componentBaseName": "Button",
      "propertyType": "padding",
      "strayValue": "16",
      "frequency": 10,
      "matchedToken": null,
      "suggestedTokenName": "spacing-16",
      "actionItem": "Fix padding in Button component...",
      "instances": [/* list of 10 button nodes */]
    },
    // ... more issues
  ]
}
```

**This is the "bible"** - contains all information.

### Step 2: Filtered Report
**generateReport.js** reads the raw JSON and applies filters:

```bash
node src/scripts/generateReport.js \
  --fileKey=ABC123 \
  --format=csv \
  --filters='{"includeProperties":{"strokeWeight":false}}'
```

Creates `output/reports/report-ABC123-2024-04-21.csv`:
```
Issue ID,Component,Property Type,Stray Value,Frequency,Matched Token,Suggested Token,Action Item
ISS-1,Button,padding,16,10,None,spacing-16,Fix padding in Button component...
ISS-2,Input,fontSize,14,8,None,fontSize-14,Fix fontSize in Input component...
```

**Why two stages?**
- Analyze once (hit Figma API)
- Report many times with different filters (no API calls)
- Fast iteration

### Step 3: Token Sync
**syncTokens.js** identifies which stray values should become tokens:

```bash
node src/scripts/syncTokens.js --fileKey=ABC123 --minFrequency=2
```

Creates `output/reports/token-sync-ABC123-2024-04-21.json`:
```json
{
  "summary": {
    "tokensToCreate": 12,
    "totalInstances": 48
  },
  "suggestedTokens": [
    {
      "suggestedName": "spacing-16",
      "value": "16",
      "frequency": 25,
      "usedIn": ["Button", "Input", "Card"]
    },
    // ... more tokens
  ]
}
```

## Scripts and Their Roles

### `analyzeFile.js`
**Purpose:** Analyze a single Figma file
**Input:** `--fileKey=ABC123`
**Output:** `output/raw/ABC123.json`
**Use Case:** Copilot runs this, gets comprehensive data

### `analyzeTeam.js`
**Purpose:** Analyze all files in a team
**Input:** `FIGMA_TEAM_ID` in .env or `--teamId=`
**Output:** `output/raw/team-analysis-{date}.json`
**Use Case:** Audit entire design system at once

### `generateReport.js`
**Purpose:** Create filtered reports from raw data
**Input:** `output/raw/ABC123.json` + filters
**Output:** `output/reports/report-*.csv` or `.json`
**Use Case:** User creates different reports without re-analyzing

### `syncTokens.js`
**Purpose:** Identify stray values that should become tokens
**Input:** `output/raw/ABC123.json`
**Output:** `output/reports/token-sync-*.json`
**Use Case:** Design system admin sees what tokens to create

## Copilot Integration

Each script is **Copilot-friendly** because:

1. **CLI Arguments Only** - No interactive prompts
   ```bash
   node script.js --key=value --format=csv
   ```

2. **Deterministic Output** - Same input → same output
   - Makes it easy to call multiple times
   - Can be chained in workflows

3. **Structured Output** - JSON/CSV
   - Easy to parse and process
   - Can be used by other tools

4. **Self-Contained** - Each script works independently
   - Can run `analyzeFile.js` multiple times for different files
   - Can run `generateReport.js` without re-analyzing

**Example Copilot Workflow:**

```
User: "Analyze my button component file and show me what tokens to create"

Copilot:
1. node src/scripts/analyzeFile.js --fileKey=BUTTON_FILE_KEY
2. node src/scripts/syncTokens.js --fileKey=BUTTON_FILE_KEY
3. Reads output/reports/token-sync-*.json
4. Shows user the recommendations
```

## Key Design Decisions

### Why No Database?
- JSON files are simple and inspectable
- No external dependencies
- Works offline after first analysis
- Easy for Copilot to understand

### Why Two-Stage Analysis?
- **Stage 1 (Analyze):** Expensive - hits Figma API
- **Stage 2 (Filter/Report):** Cheap - local files only
- Users can run "generate report" with different filters instantly

### Why Group Issues?
- Reflects reality: fixing one Button component fixes all button instances
- Reduces noise: 47 stray values → 15 real issues
- Actionable: "Fix Button" vs "Fix Button #1, #2, #3..."

### Why Primitive Detection?
- Not all stray values are equally important
- A primitive component fix solves everything downstream
- Guides users to fix root causes, not symptoms

## Extension Points

Want to add features? Here's where:

- **New property types:** Add to `ANALYZABLE_PROPERTIES` in `analyzer.js`
- **Custom matching logic:** Extend `TokenMatcher.normalizeValue()`
- **New grouping strategies:** Add methods to `Deduplicator`
- **New report formats:** Add generators to `Reporter`
- **New scripts:** Copy `analyzeFile.js` pattern for new entry points

## Performance Notes

- **One file analysis:** ~2-5 seconds (depends on component count)
- **Team analysis:** ~30-60 seconds for 50 files (respects API limits)
- **Report generation:** <1 second (local files only)

For large analyses, the script outputs progress so you know it's working.
