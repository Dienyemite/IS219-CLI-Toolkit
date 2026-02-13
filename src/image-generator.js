// Tool 2: Image Generation Tool using OpenAI DALL-E API
// This tool generates images from text prompts and saves them
// into an images folder for quick asset creation.

import OpenAI from "openai";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";
import https from "https";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const imagesDir = path.join(__dirname, "..", "images");

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Downloads an image from a URL and saves it locally.
 * @param {string} url - The image URL to download
 * @param {string} filePath - The local path to save the image
 * @returns {Promise<void>}
 */
function downloadImage(url, filePath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filePath);
    https
      .get(url, (response) => {
        response.pipe(file);
        file.on("finish", () => {
          file.close(resolve);
        });
      })
      .on("error", (err) => {
        fs.unlink(filePath, () => {});
        reject(err);
      });
  });
}

/**
 * Generates an image using OpenAI's DALL-E model.
 * @param {string} prompt - Description of the image to generate
 * @param {string} size - Image size (1024x1024, 1024x1792, 1792x1024)
 * @returns {Promise<string>} - The file path of the saved image
 */
async function generateImage(prompt, size = "1024x1024") {
  console.log(`\n🎨 Generating image: "${prompt}"\n`);
  console.log(`   Size: ${size}`);
  console.log("   Please wait, this may take a moment...\n");

  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  try {
    const response = await client.images.generate({
      model: "dall-e-3",
      prompt: prompt,
      n: 1,
      size: size,
      quality: "standard",
    });

    const imageUrl = response.data[0].url;
    const revisedPrompt = response.data[0].revised_prompt;

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const safeName = prompt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 40);
    const fileName = `${safeName}-${timestamp}.png`;
    const filePath = path.join(imagesDir, fileName);

    await downloadImage(imageUrl, filePath);

    console.log(`✅ Image saved to: ${filePath}`);
    if (revisedPrompt) {
      console.log(`📝 DALL-E revised prompt: "${revisedPrompt}"`);
    }

    return filePath;
  } catch (error) {
    throw new Error(`Image generation failed: ${error.message}`);
  }
}

/**
 * Interactive CLI mode for image generation
 */
async function interactiveMode() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (prompt) =>
    new Promise((resolve) => rl.question(prompt, resolve));

  console.log("===========================================");
  console.log("   AI Image Generator (DALL-E 3 Powered)");
  console.log("===========================================");
  console.log('Describe the image you want, or "exit" to quit.\n');

  const sizes = {
    1: "1024x1024",
    2: "1024x1792",
    3: "1792x1024",
  };

  let running = true;
  while (running) {
    const prompt = await askQuestion("🖼️  Image description: ");

    if (
      prompt.toLowerCase() === "exit" ||
      prompt.toLowerCase() === "quit"
    ) {
      console.log("\nGoodbye!\n");
      running = false;
      break;
    }

    if (!prompt.trim()) {
      console.log("Please enter a valid description.\n");
      continue;
    }

    console.log("\nSelect image size:");
    console.log("  1) 1024x1024 (Square - default)");
    console.log("  2) 1024x1792 (Portrait)");
    console.log("  3) 1792x1024 (Landscape)");

    const sizeChoice = await askQuestion("Size (1/2/3): ");
    const size = sizes[sizeChoice] || "1024x1024";

    try {
      const filePath = await generateImage(prompt, size);
      console.log(`\n🎉 Image ready at: ${filePath}\n`);
    } catch (error) {
      console.error(`\n❌ Error: ${error.message}\n`);
    }
  }

  rl.close();
}

// Run in interactive mode if executed directly
interactiveMode();

export { generateImage };
