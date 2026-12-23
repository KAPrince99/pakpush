import { loadLabEnv } from "./load-env.js";
import { runAgentLoop } from "./loop.js";

loadLabEnv();

const userMessage = process.argv.slice(2).join(" ").trim();

if (!userMessage) {
  console.error(
    'Usage: npm start -- "Dress Amani in the linen shirt and write one caption for Instagram and Facebook"',
  );
  process.exit(1);
}

try {
  const reply = await runAgentLoop(userMessage);
  console.log("\n===== AGENT REPLY =====");
  console.log(reply);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
}
