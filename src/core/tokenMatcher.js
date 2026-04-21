export class TokenMatcher {
  constructor(variables) {
    this.variables = variables || [];
    this.tokenMap = this.buildTokenMap();
  }

  buildTokenMap() {
    const map = new Map();

    if (Array.isArray(this.variables)) {
      this.variables.forEach((variable) => {
        const key = this.normalizeValue(variable.value);
        if (key) {
          if (!map.has(key)) {
            map.set(key, []);
          }
          map.get(key).push(variable);
        }
      });
    }

    return map;
  }

  normalizeValue(value) {
    if (!value) return null;

    const str = String(value).toLowerCase().trim();

    if (!str) return null;

    // Normalize colors: #FFF, #FFFFFF, rgb(255,255,255), rgba, etc.
    if (
      str.startsWith('#') ||
      str.startsWith('rgb') ||
      str.startsWith('hsl')
    ) {
      return this.normalizeColor(str);
    }

    // Normalize numbers: 16px, 16, 1.5rem, etc.
    const numMatch = str.match(/^([\d.]+)/);
    if (numMatch) {
      return numMatch[1]; // Return just the number part
    }

    return str;
  }

  normalizeColor(colorStr) {
    const s = colorStr.toLowerCase();

    // Hex to 6-digit
    if (s.startsWith('#')) {
      let hex = s.slice(1);
      if (hex.length === 3) {
        hex = hex
          .split('')
          .map((c) => c + c)
          .join('');
      }
      return `#${hex}`.toLowerCase();
    }

    // rgb/rgba/hsl to normalized form
    return s.replace(/\s/g, '');
  }

  findMatch(value) {
    const normalized = this.normalizeValue(value);

    if (!normalized) return null;

    const matches = this.tokenMap.get(normalized) || [];

    return matches.length > 0 ? matches[0] : null;
  }

  suggestTokenName(propertyType, value) {
    // Categorize property types
    const typeMap = {
      fill: 'color',
      stroke: 'color',
      strokeWeight: 'strokeWidth',
      strokeDashpattern: 'strokeDashPattern',
      paddingTop: 'spacing',
      paddingBottom: 'spacing',
      paddingLeft: 'spacing',
      paddingRight: 'spacing',
      padding: 'spacing',
      marginTop: 'spacing',
      marginBottom: 'spacing',
      marginLeft: 'spacing',
      marginRight: 'spacing',
      margin: 'spacing',
      fontSize: 'fontSize',
      lineHeight: 'lineHeight',
      letterSpacing: 'letterSpacing',
      fontWeight: 'fontWeight',
      opacity: 'opacity',
      rotation: 'rotation',
      x: 'positioning',
      y: 'positioning',
    };

    const category = typeMap[propertyType] || propertyType;
    const normalizedValue = this.normalizeValue(value);

    return `${category}-${normalizedValue}`;
  }
}
