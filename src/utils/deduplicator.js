export class Deduplicator {
  constructor(fileData) {
    this.fileData = fileData;
    this.primitiveComponents = this.identifyPrimitives();
  }

  identifyPrimitives() {
    // Identify "primitive" components (base utilities like Button, Input, etc)
    // These are typically in dedicated pages or folders
    const primitives = new Map();

    const components = this.fileData.components || {};

    Object.entries(components).forEach(([nodeId, component]) => {
      // Check if component is in a "utilities" or "primitives" page
      const isPrimitive =
        component.name.includes('/') &&
        (component.name.toLowerCase().includes('button') ||
          component.name.toLowerCase().includes('input') ||
          component.name.toLowerCase().includes('checkbox') ||
          component.name.toLowerCase().includes('radio') ||
          component.name.toLowerCase().includes('toggle') ||
          component.name.toLowerCase().includes('select'));

      if (isPrimitive) {
        const baseName = component.name.split('/')[0];
        primitives.set(component.key, {
          nodeId,
          componentName: component.name,
          baseName,
          isPrimitive: true,
        });
      }
    });

    return primitives;
  }

  deduplicate(strayValues) {
    const grouped = new Map();

    strayValues.forEach((stray) => {
      // Create a key that groups similar issues
      const baseComponentName = stray.componentName.split('/')[0];
      const groupKey = `${baseComponentName}||${stray.propertyType}||${stray.strayValue}`;

      if (!grouped.has(groupKey)) {
        grouped.set(groupKey, {
          groupKey,
          componentBaseName: baseComponentName,
          propertyType: stray.propertyType,
          strayValue: stray.strayValue,
          frequency: 0,
          instances: [],
          matchedToken: stray.matchedToken,
          suggestedTokenName: stray.suggestedTokenName,
          sourceComponent: null,
        });
      }

      const group = grouped.get(groupKey);
      group.frequency += 1;
      group.instances.push({
        nodeId: stray.nodeId,
        componentName: stray.componentName,
        componentKey: stray.componentKey,
      });

      // Check if this is a primitive component that should be the source of truth
      if (stray.componentKey && this.primitiveComponents.has(stray.componentKey)) {
        const primitive = this.primitiveComponents.get(stray.componentKey);
        group.sourceComponent = {
          isPrimitive: true,
          sourceNodeId: primitive.nodeId,
          sourceComponentName: primitive.componentName,
          pageName: 'Components / Utilities',
        };
      }
    });

    return Array.from(grouped.values()).sort(
      (a, b) => b.frequency - a.frequency
    );
  }

  generateIssueReport(dedupedGroups) {
    return dedupedGroups.map((group) => {
      if (group.sourceComponent && group.sourceComponent.isPrimitive) {
        return {
          ...group,
          actionItem: `Fix ${group.propertyType} in ${group.sourceComponent.sourceComponentName} to resolve ${group.frequency} instances`,
        };
      }

      return {
        ...group,
        actionItem: `Fix ${group.propertyType} = "${group.strayValue}" across ${group.frequency} instances`,
      };
    });
  }
}
