# Real-World Examples

Practical examples showing what you'll see when using the tool.

## Example 1: Analyzing a Component Library File

### Setup
```bash
export FILE_KEY="7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K"
```

### Run Analysis
```bash
node src/scripts/analyzeFile.js --fileKey=$FILE_KEY --report
```

### Console Output
```
──────────────────────────────────────────────────────────────
  Analyzing Figma File
──────────────────────────────────────────────────────────────

ℹ️  File Key: 7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K
ℹ️  Fetching file data...
ℹ️  Fetching variables...
ℹ️  Analyzing components for stray values...
ℹ️  Found 47 stray values
ℹ️  Deduplicating issues...
✓ Consolidated to 12 unique issues
✓ Analysis saved to output/raw/7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K.json

📊 Figma Token Compliance Report

Total Issues Found: 12
Total Instances Affected: 43

─────────────────────────────────────────

1. Fix padding in Button / Primary component on Components page to fix 10 instances
   Property: padding
   Stray Value: 16
   ○ Suggested Token: spacing-16

2. Fix fontSize in Text / Body component to fix 8 instances
   Property: fontSize
   Stray Value: 14
   ✓ Existing Token: fontSize-body

3. Fix fill in Badge / Error component to fix 5 instances
   Property: fill
   Stray Value: #E53E3E
   ○ Suggested Token: color-e53e3e

... and 9 more issues
```

### Raw Analysis Output
File: `output/raw/7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K.json`

```json
{
  "fileKey": "7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K",
  "timestamp": "2024-04-21T14:23:45.123Z",
  "summary": {
    "totalStrayValues": 47,
    "uniqueIssues": 12,
    "totalInstances": 43
  },
  "issues": [
    {
      "groupKey": "Button||padding||16",
      "componentBaseName": "Button",
      "propertyType": "padding",
      "strayValue": "16",
      "frequency": 10,
      "instances": [
        {
          "nodeId": "123:456",
          "componentName": "Button / Primary",
          "componentKey": "button-primary"
        },
        // ... 9 more instances
      ],
      "matchedToken": null,
      "suggestedTokenName": "spacing-16",
      "sourceComponent": {
        "isPrimitive": true,
        "sourceNodeId": "1:2",
        "sourceComponentName": "Button / Primary",
        "pageName": "Components / Utilities"
      },
      "actionItem": "Fix padding in Button / Primary component to resolve 10 instances"
    },
    {
      "groupKey": "Text||fontSize||14",
      "componentBaseName": "Text",
      "propertyType": "fontSize",
      "strayValue": "14",
      "frequency": 8,
      "instances": [
        // ...
      ],
      "matchedToken": {
        "id": "var-123",
        "name": "fontSize-body",
        "value": 14
      },
      "suggestedTokenName": "fontSize-14",
      "sourceComponent": null,
      "actionItem": "Fix fontSize in Text component across 8 instances - use existing token fontSize-body"
    }
    // ... 10 more issues
  ]
}
```

---

## Example 2: Generating Reports with Filters

### Create CSV Report (Default - All Properties)
```bash
node src/scripts/generateReport.js \
  --fileKey=7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K \
  --format=csv
```

Output: `output/reports/report-7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K-2024-04-21.csv`

```csv
Issue ID,Component,Property Type,Stray Value,Frequency,Matched Token,Suggested Token,Action Item,Instance Count
ISS-1,Button,padding,16,10,None,spacing-16,Fix padding in Button / Primary component to resolve 10 instances,10
ISS-2,Text,fontSize,14,8,fontSize-body,fontSize-14,Fix fontSize in Text component across 8 instances - use existing token fontSize-body,8
ISS-3,Badge,fill,#E53E3E,5,None,color-e53e3e,Fix fill in Badge / Error component to resolve 5 instances,5
ISS-4,Input,strokeWeight,2,4,None,strokeWidth-2,Fix strokeWeight in Input component across 4 instances,4
ISS-5,Card,opacity,0.5,3,None,opacity-50,Fix opacity in Card component across 3 instances,3
ISS-6,Button,stroke,#999999,2,None,color-999999,Fix stroke in Button component across 2 instances,2
ISS-7,Checkbox,padding,8,2,spacing-sm,spacing-8,Fix padding in Checkbox / Default component - use existing token spacing-sm,2
ISS-8,Radio,margin,12,2,spacing-md,spacing-12,Fix margin in Radio component across 2 instances,2
ISS-9,Toggle,fontSize,12,1,fontSize-sm,fontSize-12,Fix fontSize in Toggle / Small component - use existing token fontSize-sm,1
ISS-10,Alert,fill,#FFF3CD,1,None,color-fff3cd,Fix fill in Alert / Warning component to resolve 1 instances,1
```

### Filter: Hide Stroke-Related Properties
```bash
node src/scripts/generateReport.js \
  --fileKey=7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K \
  --format=csv \
  --filters='{"includeProperties":{"stroke":false,"strokeWeight":false}}'
```

Output is shorter - excludes stroke-related issues:
```csv
Issue ID,Component,Property Type,Stray Value,Frequency,Matched Token,Suggested Token,Action Item,Instance Count
ISS-1,Button,padding,16,10,None,spacing-16,Fix padding in Button / Primary component to resolve 10 instances,10
ISS-2,Text,fontSize,14,8,fontSize-body,fontSize-14,...,8
ISS-3,Badge,fill,#E53E3E,5,None,color-e53e3e,...,5
ISS-5,Card,opacity,0.5,3,None,opacity-50,...,3
ISS-7,Checkbox,padding,8,2,spacing-sm,spacing-8,...,2
ISS-8,Radio,margin,12,2,spacing-md,spacing-12,...,2
ISS-9,Toggle,fontSize,12,1,fontSize-sm,fontSize-12,...,1
ISS-10,Alert,fill,#FFF3CD,1,None,color-fff3cd,...,1
```

### Filter: Only Show High-Frequency Issues
```bash
node src/scripts/generateReport.js \
  --fileKey=7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K \
  --format=json \
  --filters='{"minFrequency":5}'
```

Output shows only issues affecting 5+ instances:
```json
{
  "summary": {
    "totalIssues": 3,
    "totalInstances": 23,
    "propertyBreakdown": {
      "padding": { "count": 1, "instances": 10 },
      "fontSize": { "count": 1, "instances": 8 },
      "fill": { "count": 1, "instances": 5 }
    }
  },
  "issues": [
    {
      "id": "ISS-1",
      "componentBaseName": "Button",
      "propertyType": "padding",
      "strayValue": "16",
      "frequency": 10,
      "suggestedTokenName": "spacing-16",
      "actionItem": "Fix padding in Button / Primary..."
    },
    // ... only 2 more (frequency >= 5)
  ]
}
```

---

## Example 3: Token Creation Workflow

### Get Token Recommendations
```bash
node src/scripts/syncTokens.js \
  --fileKey=7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K \
  --minFrequency=2
```

Console output:
```
──────────────────────────────────────────────────────────────
  Token Sync Report
──────────────────────────────────────────────────────────────

ℹ️  File Key: 7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K
ℹ️  Min Frequency Threshold: 2

ℹ️  Found 8 candidate tokens to create

📋 Tokens to Create:

1. spacing-16
   Value: 16
   Used in: 10 components
   Total Instances: 10

2. fontSize-14
   Value: 14
   Used in: 8 components
   Total Instances: 8

3. color-e53e3e
   Value: #E53E3E
   Used in: 5 components
   Total Instances: 5

4. strokeWidth-2
   Value: 2
   Used in: 4 components
   Total Instances: 4

5. opacity-50
   Value: 0.5
   Used in: 3 components
   Total Instances: 3

6. color-999999
   Value: #999999
   Used in: 2 components
   Total Instances: 2

7. spacing-12
   Value: 12
   Used in: 2 components
   Total Instances: 2

8. spacing-8
   Value: 8
   Used in: 2 components
   Total Instances: 2

✓ Token sync complete: output/reports/token-sync-7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K-2024-04-21.json
```

### JSON Output
```json
{
  "fileKey": "7X8Y9Z0A1B2C3D4E5F6G7H8I9J0K",
  "timestamp": "2024-04-21T14:45:00.000Z",
  "summary": {
    "tokensToCreate": 8,
    "totalInstances": 37
  },
  "suggestedTokens": [
    {
      "suggestedName": "spacing-16",
      "value": "16",
      "propertyType": "padding",
      "frequency": 10,
      "usedIn": [
        "Button",
        "Input",
        "Card"
      ]
    },
    // ... more tokens
  ]
}
```

**Action:** 
1. Review suggestions
2. Rename them if needed (e.g., `spacing-16` → `spacing-lg`)
3. Create in Figma design system file
4. Update components to use the new tokens

---

## Example 4: Team-Wide Analysis

### Analyze All Team Files
```bash
FIGMA_TEAM_ID=your_team_id node src/scripts/analyzeTeam.js --limit=20
```

Console output:
```
──────────────────────────────────────────────────────────────
  Analyzing All Team Files
──────────────────────────────────────────────────────────────

ℹ️  Team ID: your_team_id
ℹ️  File Limit: 20

ℹ️  Fetching team files...
ℹ️  Found 20 files to analyze

ℹ️  [1/20] Analyzing "Component Library"...
ℹ️  [2/20] Analyzing "Marketing Website"...
ℹ️  [3/20] Analyzing "Mobile App"...
// ... progress
✓ Marketing Website: 8 issues
✓ Mobile App: 15 issues
✓ Component Library: 12 issues
✓ Blog Pages: 3 issues
// ...

──────────────────────────────────────────────────────────────
Team Analysis Complete
──────────────────────────────────────────────────────────────

✓ Analyzed 20 files
✓ Total Issues: 156
✓ Total Instances: 487
```

Output: `output/raw/team-analysis-2024-04-21.json`
```json
{
  "teamId": "your_team_id",
  "timestamp": "2024-04-21T15:00:00.000Z",
  "filesAnalyzed": 20,
  "summary": {
    "totalIssues": 156,
    "totalInstances": 487,
    "filesWithIssues": 18
  },
  "files": [
    {
      "fileKey": "ABC123",
      "fileName": "Component Library",
      "issueCount": 12,
      "instanceCount": 43,
      "issues": [ /* full issue list */ ]
    },
    {
      "fileKey": "DEF456",
      "fileName": "Marketing Website",
      "issueCount": 8,
      "instanceCount": 24,
      "issues": [ /* ... */ ]
    }
    // ... 18 more files
  ]
}
```

---

## Example 5: Integration with Copilot

### Scenario: "Show me all non-stroke issues in my Button file"

```
You: "Generate a report for my button components file, 
      but exclude strokeWeight and stroke properties"

Copilot runs:
1. node src/scripts/analyzeFile.js --fileKey=BUTTON_FILE --report
2. node src/scripts/generateReport.js \
     --fileKey=BUTTON_FILE \
     --format=csv \
     --filters='{"includeProperties":{"stroke":false,"strokeWeight":false}}'
3. Displays the CSV in a formatted table

You get: A clean report showing only fill, padding, fontSize issues
```

---

## Key Takeaways

1. **Raw analysis** is comprehensive and reusable
2. **Filtered reports** let you focus on what matters
3. **Smart deduplication** shows root causes, not symptoms
4. **Token sync** gives you a to-do list for design system work
5. **Team analysis** reveals patterns across all files

Use these examples to understand what each script produces and how to use the output!
