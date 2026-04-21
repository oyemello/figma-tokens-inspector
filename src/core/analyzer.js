import { TokenMatcher } from './tokenMatcher.js';

const ANALYZABLE_PROPERTIES = [
  'fill',
  'stroke',
  'strokeWeight',
  'padding',
  'paddingLeft',
  'paddingRight',
  'paddingTop',
  'paddingBottom',
  'fontSize',
  'lineHeight',
  'letterSpacing',
  'fontWeight',
  'opacity',
  'rotation',
  'x',
  'y',
];

export class ComponentAnalyzer {
  constructor(fileData, variablesData) {
    this.fileData = fileData;
    this.variablesData = variablesData;
    this.matcher = new TokenMatcher(this.extractVariableValues(variablesData));
    this.strayValues = [];
  }

  extractVariableValues(variablesData) {
    const values = [];

    if (!variablesData?.variables) return values;

    Object.values(variablesData.variables).forEach((variable) => {
      if (variable.valuesByMode) {
        Object.values(variable.valuesByMode).forEach((modeValue) => {
          values.push({
            id: variable.id,
            name: variable.name,
            value: modeValue,
          });
        });
      }
    });

    return values;
  }

  analyzeFile() {
    // If we have a flat nodes map (from /nodes API), analyze those
    if (this.fileData.nodes) {
      Object.entries(this.fileData.nodes).forEach(([nodeId, nodeWrapper]) => {
        // Handle both raw nodes and wrappers from /nodes API
        const componentData = this.fileData.components?.[nodeId] || { 
          key: nodeId, 
          name: nodeWrapper.document?.name || nodeWrapper.name || nodeId 
        };
        this.analyzeComponent(nodeId, componentData);
      });
    } else {
      // Fallback to iterating over the components dictionary
      const components = this.fileData.components || {};
      Object.entries(components).forEach(([nodeId, component]) => {
        this.analyzeComponent(nodeId, component);
      });
    }

    return this.strayValues;
  }

  analyzeComponent(nodeId, componentData) {
    if (!this.fileData.nodes || !this.fileData.nodes[nodeId]) {
      return;
    }

    let node = this.fileData.nodes[nodeId];
    
    // Handle the wrapper from the /nodes API
    if (node && node.document) {
      node = node.document;
    }

    if (!node) return;

    ANALYZABLE_PROPERTIES.forEach((prop) => {
      const value = this.getPropertyValue(node, prop);

      if (value !== null && value !== undefined) {
        const binding = this.getVariableBinding(node, prop);

        if (!binding) {
          // This is a stray value - not bound to a variable
          this.strayValues.push({
            nodeId,
            componentKey: componentData.key,
            componentName: componentData.name,
            propertyType: prop,
            strayValue: value,
            hasVariableBinding: false,
            matchedToken: this.matcher.findMatch(value),
            suggestedTokenName: this.matcher.suggestTokenName(prop, value),
          });
        }
      }
    });
  }

  getPropertyValue(node, propertyType) {
    if (propertyType === 'fill' && node.fills && node.fills[0]) {
      const fill = node.fills[0];
      return fill.color ? this.colorToHex(fill.color) : fill.type;
    }
    if (propertyType === 'stroke' && node.strokes && node.strokes[0]) {
      const stroke = node.strokes[0];
      return stroke.color ? this.colorToHex(stroke.color) : stroke.type;
    }
    if (node[propertyType]) {
      return node[propertyType];
    }

    return null;
  }

  colorToHex(color) {
    const toHex = (v) => {
      const hex = Math.round(v * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`.toUpperCase();
  }

  getVariableBinding(node, propertyType) {
    // Check if property is bound to a variable
    if (!node.variableBindings) return null;

    return node.variableBindings[propertyType] || null;
  }
}
