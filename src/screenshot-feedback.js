// Tool 3: Website Screenshot & Design Feedback Tool
// Uses Playwright to capture website screenshots, then sends them
// to Google Gemini for AI-powered design feedback and analysis.

import { chromium } from "playwright";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const screenshotsDir = path.join(__dirname, "..", "screenshots");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Takes a screenshot of a website using Playwright.
 * @param {string} url - The website URL to screenshot
 * @param {boolean} fullPage - Whether to capture the full page
 * @returns {Promise<string>} - The file path of the saved screenshot
 */
async function takeScreenshot(url, fullPage = true) {
  console.log(`\n📸 Taking screenshot of: ${url}\n`);

  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safeName = url
    .replace(/https?:\/\//, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .slice(0, 40);
  const fileName = `${safeName}-${timestamp}.png`;
  const filePath = path.join(screenshotsDir, fileName);

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
    });
    const page = await context.newPage();

    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    await page.screenshot({ path: filePath, fullPage: fullPage });

    console.log(`✅ Screenshot saved to: ${filePath}`);
    return filePath;
  } catch (error) {
    throw new Error(`Screenshot failed: ${error.message}`);
  } finally {
    await browser.close();
  }
}

/**
 * Sends a screenshot to Google Gemini for design feedback.
 * @param {string} imagePath - Path to the screenshot image
 * @param {string} url - The original URL (for context)
 * @returns {Promise<string>} - Gemini's design feedback
 */
async function getDesignFeedback(imagePath, url) {
  console.log("\n🤖 Sending screenshot to Gemini for design analysis...\n");

  const imageData = fs.readFileSync(imagePath);
  const base64Image = imageData.toString("base64");

  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const prompt = `You are an expert UI/UX designer and web design critic. Analyze this screenshot of the website "${url}" and provide detailed, actionable design feedback.

Please evaluate and provide feedback on:

1. **Visual Hierarchy** - Is the content organized with a clear visual hierarchy? Are headings, subheadings, and body text well-differentiated?

2. **Color Scheme** - Are the colors harmonious? Is there sufficient contrast for readability? Does the palette convey the right mood?

3. **Typography** - Are font choices appropriate? Is text readable at all sizes? Is there good use of font weights and styles?

4. **Layout & Spacing** - Is the layout balanced? Is whitespace used effectively? Are elements properly aligned?

5. **Navigation** - Is the navigation intuitive and easy to find? Are links and buttons clearly identifiable?

6. **Responsiveness Indicators** - Does the design appear to be mobile-friendly based on the layout structure?

7. **Overall Impression** - What is the overall impression? What are the top 3 strengths and top 3 areas for improvement?

Provide specific, actionable suggestions for each area.`;

  try {
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: "image/png",
          data: base64Image,
        },
      },
    ]);

    const feedback = result.response.text();
    return feedback;
  } catch (error) {
    throw new Error(`Gemini feedback failed: ${error.message}`);
  }
}

/**
 * Saves design feedback to a markdown file.
 * @param {string} url - The website URL
 * @param {string} feedback - The design feedback
 * @param {string} screenshotPath - Path to the screenshot
 * @returns {string} - The file path where the feedback was saved
 */
function saveFeedbackReport(url, feedback, screenshotPath) {
  const reportsDir = path.join(__dirname, "..", "reports");
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safeName = url
    .replace(/https?:\/\//, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .slice(0, 40);
  const fileName = `design-feedback-${safeName}-${timestamp}.md`;
  const filePath = path.join(reportsDir, fileName);

  const markdown = `# Design Feedback Report

**Website:** ${url}
**Date:** ${new Date().toLocaleString()}
**Screenshot:** ${screenshotPath}

---

${feedback}
`;

  fs.writeFileSync(filePath, markdown, "utf-8");
  return filePath;
}

/**
 * Full pipeline: screenshot a website and get Gemini design feedback.
 * @param {string} url - The website URL
 * @returns {Promise<{screenshot: string, feedback: string, report: string}>}
 */
async function screenshotAndFeedback(url) {
  const screenshotPath = await takeScreenshot(url);
  const feedback = await getDesignFeedback(screenshotPath, url);
  const reportPath = saveFeedbackReport(url, feedback, screenshotPath);

  return {
    screenshot: screenshotPath,
    feedback: feedback,
    report: reportPath,
  };
}

/**
 * Interactive CLI mode for screenshot + design feedback
 */
async function interactiveMode() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (prompt) =>
    new Promise((resolve) => rl.question(prompt, resolve));

  console.log("=================================================");
  console.log("   Website Screenshot & Design Feedback Tool");
  console.log("   (Playwright + Google Gemini Powered)");
  console.log("=================================================");
  console.log('Enter a website URL to analyze, or "exit" to quit.\n');

  let running = true;
  while (running) {
    const url = await askQuestion("🌐 Website URL: ");

    if (url.toLowerCase() === "exit" || url.toLowerCase() === "quit") {
      console.log("\nGoodbye!\n");
      running = false;
      break;
    }

    if (!url.trim()) {
      console.log("Please enter a valid URL.\n");
      continue;
    }

    // Ensure URL has protocol
    let fullUrl = url;
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      fullUrl = `https://${url}`;
    }

    try {
      const result = await screenshotAndFeedback(fullUrl);

      console.log("\n--- Design Feedback ---\n");
      console.log(result.feedback);
      console.log("\n--- End of Feedback ---\n");
      console.log(`📸 Screenshot: ${result.screenshot}`);
      console.log(`📄 Report saved: ${result.report}\n`);
    } catch (error) {
      console.error(`\n❌ Error: ${error.message}\n`);
    }
  }

  rl.close();
}

// Run in interactive mode if executed directly
interactiveMode();

export { takeScreenshot, getDesignFeedback, screenshotAndFeedback };
