import 'dotenv/config.js';
import { FigmaAPI } from './src/core/figmaAPI.js';

const PAT = process.env.FIGMA_PAT;
const fileKey = 'uqGQ7Ua9d0XzCEJ2MANctF';

async function findAccordionPage() {
  const api = new FigmaAPI(PAT);
  try {
    console.log('Fetching file structure...');
    const data = await api.getFile(fileKey, { depth: 1 });
    const accordionPage = data.document.children.find(
      (child) => child.name.toLowerCase() === 'accordion'
    );

    if (accordionPage) {
      console.log(`Found Accordion Page: ${accordionPage.name} (ID: ${accordionPage.id})`);
    } else {
      console.log('Accordion page not found. Available pages:');
      data.document.children.forEach((child) => console.log(`- ${child.name}`));
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

findAccordionPage();
