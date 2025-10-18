async function createTaskWithMultipleFiles() {
  console.log("═══════════════════════════════════════");
  console.log("Example 2c: Uploading Multiple Files");
  console.log("═══════════════════════════════════════\n");

  console.log("📝 Creating a task with multiple attachments...\n");

  const response = await fetch("https://api.manus.ai/v1/tasks", {
    method: "POST",
    headers: {
      API_KEY: process.env.MANUS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: "Compare these two images and describe the differences",
      attachments: [
        {
          filename: "image1.jpg",
          url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4",
          mimeType: "image/jpeg",
        },
        {
          filename: "image2.jpg",
          url: "https://images.unsplash.com/photo-1519681393784-d120267933ba",
          mimeType: "image/jpeg",
        },
      ],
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
  console.log("\n💡 The task is comparing multiple images.\n");

  return data;
}

async function main() {
  try {
    await createTaskWithMultipleFiles();
  } catch (error) {
    console.error("❌ Error:", (error as Error).message);
    process.exit(1);
  }
}

main();
