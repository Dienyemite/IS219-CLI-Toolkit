// IS219 CLI Toolkit - Main Entry Point
// An AI-powered CLI toolkit with three tools:
//   1. Web Search Agent (OpenAI) - Online research and document generation
//   2. Image Generator (DALL-E 3) - AI image generation for website assets
//   3. Screenshot & Design Feedback (Playwright + Gemini) - Website design analysis

import readline from "readline";
import { webSearch, saveReport } from "./src/web-search.js";
import { generateImage } from "./src/image-generator.js";
import {
  screenshotAndFeedback,
  takeScreenshot,
  getDesignFeedback,
} from "./src/screenshot-feedback.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const askQuestion = (prompt) =>
  new Promise((resolve) => rl.question(prompt, resolve));

function showBanner() {
  console.log("\n=============================================");
  console.log("        IS219 AI CLI Toolkit");
  console.log("=============================================");
  console.log("  1) Web Search Agent   - Research topics online");
  console.log("  2) Image Generator    - Create images with DALL-E 3");
  console.log("  3) Design Feedback    - Screenshot & analyze websites");
  console.log("  4) Exit");
  console.log("=============================================\n");
}

async function runWebSearch() {
  console.log("\n--- Web Search Agent ---\n");
  const query = await askQuestion("🔎 Enter your research topic: ");
  if (!query.trim()) {
    console.log("No query entered.\n");
    return;
  }

  try {
    const results = await webSearch(query);
    console.log("\n--- Research Results ---\n");
    console.log(results);
    console.log("\n--- End of Results ---\n");

    const save = await askQuestion("💾 Save report to file? (yes/no): ");
    if (save.toLowerCase() === "yes" || save.toLowerCase() === "y") {
      const filePath = saveReport(query, results);
      console.log(`\n✅ Report saved to: ${filePath}\n`);
    }
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}\n`);
  }
}

async function runImageGenerator() {
  console.log("\n--- Image Generator (DALL-E 3) ---\n");
  const prompt = await askQuestion("🖼️  Describe the image to generate: ");
  if (!prompt.trim()) {
    console.log("No description entered.\n");
    return;
  }

  console.log("\nSelect image size:");
  console.log("  1) 1024x1024 (Square - default)");
  console.log("  2) 1024x1792 (Portrait)");
  console.log("  3) 1792x1024 (Landscape)");
  const sizeChoice = await askQuestion("Size (1/2/3): ");

  const sizes = { 1: "1024x1024", 2: "1024x1792", 3: "1792x1024" };
  const size = sizes[sizeChoice] || "1024x1024";

  try {
    const filePath = await generateImage(prompt, size);
    console.log(`\n🎉 Image saved to: ${filePath}\n`);
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}\n`);
  }
}

async function runDesignFeedback() {
  console.log("\n--- Website Screenshot & Design Feedback ---\n");
  let url = await askQuestion("🌐 Enter the website URL: ");
  if (!url.trim()) {
    console.log("No URL entered.\n");
    return;
  }

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = `https://${url}`;
  }

  try {
    const result = await screenshotAndFeedback(url);
    console.log("\n--- Design Feedback from Gemini ---\n");
    console.log(result.feedback);
    console.log("\n--- End of Feedback ---\n");
    console.log(`📸 Screenshot: ${result.screenshot}`);
    console.log(`📄 Report saved: ${result.report}\n`);
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}\n`);
  }
}

async function main() {
  showBanner();

  let running = true;
  while (running) {
    const choice = await askQuestion("Select a tool (1-4): ");

    switch (choice.trim()) {
      case "1":
        await runWebSearch();
        showBanner();
        break;
      case "2":
        await runImageGenerator();
        showBanner();
        break;
      case "3":
        await runDesignFeedback();
        showBanner();
        break;
      case "4":
        console.log("\nGoodbye!\n");
        running = false;
        break;
      default:
        console.log("Please select 1, 2, 3, or 4.\n");
    }
  }

  rl.close();
}

main();
