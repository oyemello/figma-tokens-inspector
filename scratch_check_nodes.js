import 'dotenv/config.js';
import { FigmaAPI } from './src/core/figmaAPI.js';

const PAT = process.env.FIGMA_PAT;
const fileKey = 'uqGQ7Ua9d0XzCEJ2MANctF';
const nodeId = '31:2385';

async function checkNodeTypes() {
  const api = new FigmaAPI(PAT);
  try {
    const data = await api.getFile(fileKey, { ids: nodeId, depth: 2 });
    const page = data.nodes[nodeId].document;
    
    console.log(`Page: ${page.name}`);
    console.log('Top level nodes:');
    page.children.forEach(child => {
        console.log(`- [${child.type}] ${child.name} (ID: ${child.id})`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkNodeTypes();
