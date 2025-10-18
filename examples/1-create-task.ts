const MANUS_API_KEY = process.env.MANUS_API_KEY;

if (!MANUS_API_KEY) {
  console.error("❌ MANUS_API_KEY is not set in .env file");
  console.log("\n💡 To fix this:");
  console.log("1. Create a .env file in the root directory");
  console.log("2. Add: MANUS_API_KEY=your_api_key_here");
  console.log(
    "3. Get your API key from: http://manus.im/app?show_settings=integrations&app_name=api"
  );
  process.exit(1);
}

async function createTask() {
  console.log("═══════════════════════════════════════");
  console.log("Example 1: Creating Your First Task");
  console.log("═══════════════════════════════════════\n");

  console.log("📝 Creating a new task...\n");

  const response = await fetch("https://api.manus.ai/v1/tasks", {
    method: "POST",
    headers: {
      API_KEY: MANUS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: "What are the top 3 programming languages in 2025?",
      taskMode: "agent",
      agentProfile: "quality",
      createShareableLink: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Manus API error: ${response.statusText}`);
  }

  const data = await response.json();

  console.log("✅ Task created successfully!\n");
  console.log("📋 Task Details:");
  console.log("─────────────────────────────────────");
  console.log("Task ID:    ", data.task_id);
  console.log("Task Title: ", data.task_title);
  console.log("Task URL:   ", data.task_url);
  console.log("Share URL:  ", data.share_url);
  console.log("\n💡 The task is now running asynchronously.");
  console.log("   Visit the Task URL to see real-time progress.");
  console.log(
    "\n🔗 You can share the Share URL with others to view the result.\n"
  );

  return data;
}

createTask().catch((error) => {
  console.error("❌ Error:", error.message);
  process.exit(1);
});
