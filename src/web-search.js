// Tool 1: Web Search Agent using OpenAI's Responses API with web_search tool
// This tool uses OpenAI's built-in web search capability to conduct
// online research and generate documents with up-to-date information.

import OpenAI from "openai";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const reportsDir = path.join(__dirname, "..", "reports");

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Uses OpenAI's web search agent to research a topic online
 * and return up-to-date information.
 * @param {string} query - The research topic or question
 * @returns {Promise<string>} - The research results
 */
async function webSearch(query) {
  console.log(`\n🔍 Searching the web for: "${query}"\n`);
  console.log("Please wait, conducting online research...\n");

  try {
    const response = await client.responses.create({
      model: "gpt-4o-mini",
      tools: [{ type: "web_search_preview" }],
      input: `Research the following topic and provide a comprehensive, well-organized summary with the most current and up-to-date information available. Include key facts, recent developments, and relevant details. Topic: ${query}`,
    });

    const resultText = response.output_text;
    return resultText;
  } catch (error) {
    throw new Error(`Web search failed: ${error.message}`);
  }
}

/**
 * Saves research results to a markdown file in the reports directory.
 * @param {string} query - The original search query
 * @param {string} content - The research content to save
 * @returns {string} - The file path where the report was saved
 */
function saveReport(query, content) {
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safeName = query
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 50);
  const fileName = `${safeName}-${timestamp}.md`;
  const filePath = path.join(reportsDir, fileName);

  const markdown = `# Research Report: ${query}\n\n**Generated:** ${new Date().toLocaleString()}\n\n---\n\n${content}\n`;

  fs.writeFileSync(filePath, markdown, "utf-8");
  return filePath;
}

/**
 * Interactive CLI mode for web search
 */
async function interactiveMode() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (prompt) =>
    new Promise((resolve) => rl.question(prompt, resolve));

  console.log("===========================================");
  console.log("   AI Web Search Agent (OpenAI Powered)");
  console.log("===========================================");
  console.log('Type your research query, or "exit" to quit.\n');

  let running = true;
  while (running) {
    const query = await askQuestion("🔎 Search query: ");

    if (query.toLowerCase() === "exit" || query.toLowerCase() === "quit") {
      console.log("\nGoodbye!\n");
      running = false;
      break;
    }

    if (!query.trim()) {
      console.log("Please enter a valid query.\n");
      continue;
    }

    try {
      const results = await webSearch(query);
      console.log("--- Research Results ---\n");
      console.log(results);
      console.log("\n--- End of Results ---\n");

      const save = await askQuestion(
        "💾 Save this report to a file? (yes/no): "
      );
      if (save.toLowerCase() === "yes" || save.toLowerCase() === "y") {
        const filePath = saveReport(query, results);
        console.log(`\n✅ Report saved to: ${filePath}\n`);
      }
    } catch (error) {
      console.error(`\n❌ Error: ${error.message}\n`);
    }
  }

  rl.close();
}

// Run in interactive mode if executed directly
interactiveMode();

export { webSearch, saveReport };
