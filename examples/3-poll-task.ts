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

interface TaskStatus {
  id: string;
  status: "pending" | "running" | "completed" | "failed";
  error?: string;
  output?: Array<{
    role: string;
    content: Array<{
      type: string;
      text?: string;
    }>;
  }>;
  credit_usage?: number;
}

async function pollTask(taskId: string, maxAttempts = 60): Promise<TaskStatus> {
  console.log("🔄 Starting to poll task status...\n");

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const response = await fetch(`https://api.manus.ai/v1/tasks/${taskId}`, {
      headers: {
        API_KEY: MANUS_API_KEY,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch task: ${response.statusText}`);
    }

    let data: TaskStatus = await response.json();
    const timestamp = new Date().toLocaleTimeString();

    console.log(
      `[${timestamp}] Attempt ${attempt}/${maxAttempts} - Status: ${data.status}`
    );

    if (data.status === "completed") {
      console.log("\n✅ Task completed! Waiting 5s for final result...\n");
      await new Promise((resolve) => setTimeout(resolve, 5000));

      const finalResponse = await fetch(
        `https://api.manus.ai/v1/tasks/${taskId}`,
        {
          headers: {
            API_KEY: process.env.MANUS_API_KEY,
          },
        }
      );

      if (finalResponse.ok) {
        data = await finalResponse.json();
      }

      return data;
    }

    if (data.status === "failed") {
      console.log("\n❌ Task failed!\n");
      if (data.error) {
        console.log("Error:", data.error);
      }
      throw new Error(`Task failed: ${data.error || "Unknown error"}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 5000));
  }

  throw new Error("Task polling timed out");
}

async function createAndPollTask() {
  console.log("═══════════════════════════════════════");
  console.log("Example 3: Create and Poll Task");
  console.log("═══════════════════════════════════════\n");

  console.log(
    "📝 Creating a new task with agent mode and quality profile...\n"
  );

  const createResponse = await fetch("https://api.manus.ai/v1/tasks", {
    method: "POST",
    headers: {
      API_KEY: process.env.MANUS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: "Can you help me write a joke in a markdown file for me?",
      taskMode: "agent",
      agentProfile: "quality",
      createShareableLink: true,
    }),
  });

  if (!createResponse.ok) {
    throw new Error(`Manus API error: ${createResponse.statusText}`);
  }

  const taskData = await createResponse.json();

  console.log("✅ Task created successfully!\n");
  console.log("📋 Task Details:");
  console.log("─────────────────────────────────────");
  console.log("Task ID:    ", taskData.task_id);
  console.log("Task Title: ", taskData.task_title);
  console.log("Task URL:   ", taskData.task_url);
  console.log("Share URL:  ", taskData.share_url);
  console.log("\n");

  const completedTask = await pollTask(taskData.task_id);

  console.log("📊 Final Task Results:");
  console.log("─────────────────────────────────────");
  console.log("Task ID:      ", completedTask.id);
  console.log("Status:       ", completedTask.status);
  console.log("Credit Usage: ", completedTask.credit_usage || "N/A");

  if (completedTask.output && completedTask.output.length > 0) {
    console.log("\n📄 Output:");
    console.log("─────────────────────────────────────");
    for (const message of completedTask.output) {
      if (message.role === "assistant" && message.content) {
        for (const content of message.content) {
          if (content.type === "output_text" && content.text) {
            console.log(content.text.substring(0, 500));
            if (content.text.length > 500) {
              console.log("\n... (truncated for display)");
            }
          }
        }
      }
    }
  }

  console.log("\n✨ Task completed and results retrieved!\n");
  return completedTask;
}

createAndPollTask().catch((error) => {
  console.error("\n❌ Error:", error.message);
  process.exit(1);
});
