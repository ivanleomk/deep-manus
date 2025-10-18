import { openai } from "@ai-sdk/openai";
import {
  streamText,
  UIMessage,
  convertToModelMessages,
  tool,
  stepCountIs,
  createUIMessageStream,
  createUIMessageStreamResponse,
} from "ai";
import { z } from "zod";
import { QueryState, SearchAgentOutput } from "@/types/chat";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

interface ManusTaskResponse {
  task_id: string;
  task_title: string;
  task_url: string;
  share_url: string;
}

interface ManusTaskStatus {
  id: string;
  object: string;
  created_at: string;
  updated_at: string;
  status: "pending" | "completed" | "failed";
  model: string;
  metadata: {
    share_url: string;
    task_url: string;
  };
  output: Array<{
    id: string;
    status: string;
    role: "user" | "assistant";
    type: string;
    content: Array<{
      type: string;
      text: string;
      fileUrl?: string;
      fileName?: string;
      mimeType?: string;
    }>;
  }>;
  credit_usage: number;
}

async function pollTaskStatus(taskId: string): Promise<ManusTaskStatus> {
  const response = await fetch(`https://api.manus.ai/v1/tasks/${taskId}`, {
    method: "GET",
    headers: {
      API_KEY: process.env.MANUS_API_KEY || "",
    },
  });

  if (!response.ok) {
    throw new Error(`Manus API error: ${response.statusText}`);
  }

  return await response.json();
}

function extractMessages(status: ManusTaskStatus) {
  return status.output
    .filter((msg) => msg.role === "assistant")
    .flatMap((msg) =>
      msg.content.map((c) => ({
        role: msg.role,
        text: c.type === "output_text" ? c.text : "",
        fileUrl: c.type === "output_file" ? c.fileUrl : undefined,
        fileName: c.type === "output_file" ? c.fileName : undefined,
        mimeType: c.type === "output_file" ? c.mimeType : undefined,
      }))
    );
}

async function searchQuery(
  query: string,
  mode: "agent" | "chat"
): Promise<{ taskResponse: ManusTaskResponse; finalStatus: ManusTaskStatus }> {
  const response = await fetch("https://api.manus.ai/v1/tasks", {
    method: "POST",
    headers: {
      API_KEY: process.env.MANUS_API_KEY || "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: query,
      taskMode: mode,
      connectors: [],
      createShareableLink: mode === "chat",
      agentProfile: "speed",
    }),
  });

  if (!response.ok) {
    throw new Error(`Manus API error: ${response.statusText}`);
  }

  const taskResponse = await response.json();
  const taskId = taskResponse.task_id;

  let status: ManusTaskStatus;
  do {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    status = await pollTaskStatus(taskId);
    console.log(status);
  } while (status.status != "completed");

  // Wait an additional 10s and poll one more time for final result
  await new Promise((resolve) => setTimeout(resolve, 10000));
  status = await pollTaskStatus(taskId);

  return { taskResponse, finalStatus: status };
}

export async function POST(req: Request) {
  const {
    messages,
  }: {
    messages: UIMessage[];
  } = await req.json();

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const result = streamText({
        model: openai("gpt-4.1"),
        messages: convertToModelMessages(messages),
        system:
          "You are a helpful assistant that can answer questions and help with tasks.",
        tools: {
          searchAgent: tool({
            description:
              "Search agent with two modes: 'chat' for quick responses or 'agent' for complex queries with sandbox",
            inputSchema: z.object({
              queries: z
                .array(
                  z.object({
                    query: z.string(),
                    mode: z.enum(["agent", "chat"]).default("chat"),
                  })
                )
                .describe(
                  "This is good for dispatching multiple agents to help answer user queries. Default to using this where possible and then finalise your final response based on the results."
                ),
            }),
            async *execute({ queries }) {
              const queryStates: QueryState[] = queries.map((q) => ({
                query: q.query,
                mode: q.mode,
                status: "pending",
                result: undefined,
                taskTitle: undefined,
                shareUrl: undefined,
                taskId: undefined,
              }));

              yield {
                status: "searching",
                queries: [...queryStates],
              } satisfies SearchAgentOutput;

              const searchPromises = queries.map((q, idx) =>
                (async () => {
                  try {
                    queryStates[idx].status = "initializing";

                    const response = await fetch("https://api.manus.ai/v1/tasks", {
                      method: "POST",
                      headers: {
                        API_KEY: process.env.MANUS_API_KEY || "",
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({
                        prompt: q.query,
                        taskMode: q.mode,
                        connectors: [],
                        createShareableLink: q.mode === "chat",
                        agentProfile: "speed",
                      }),
                    });

                    if (!response.ok) {
                      throw new Error(`Manus API error: ${response.statusText}`);
                    }

                    const taskResponse = await response.json();
                    const taskId = taskResponse.task_id;

                    queryStates[idx].taskId = taskResponse.task_id;
                    queryStates[idx].taskTitle = taskResponse.task_title;
                    queryStates[idx].shareUrl =
                      taskResponse.share_url ||
                      `https://manus.im/app/${taskResponse.task_id}`;
                    queryStates[idx].status = "active";

                    let status: ManusTaskStatus;
                    do {
                      await new Promise((resolve) => setTimeout(resolve, 5000));
                      status = await pollTaskStatus(taskId);
                      
                      const messages = extractMessages(status);
                      if (messages.length > 0) {
                        queryStates[idx].result = messages.filter((m) => m.text || m.fileUrl);
                      }
                    } while (status.status !== "completed" && status.status !== "failed");

                    await new Promise((resolve) => setTimeout(resolve, 10000));
                    status = await pollTaskStatus(taskId);
                    
                    const finalMessages = extractMessages(status);
                    queryStates[idx].result =
                      finalMessages.length > 0
                        ? finalMessages.filter((m) => m.text || m.fileUrl)
                        : undefined;
                    queryStates[idx].status = "complete";
                  } catch (error) {
                    const errorMessage =
                      error instanceof Error ? error.message : "Unknown error";
                    queryStates[idx].status = "complete";
                    queryStates[idx].result = [
                      {
                        role: "error",
                        text: `Error searching for "${q.query}": ${errorMessage}`,
                      },
                    ];
                  }
                })()
              );

              const pollInterval = setInterval(() => {}, 500);

              while (
                searchPromises.some((p) =>
                  queryStates.some((q) => q.status !== "complete")
                )
              ) {
                await new Promise((resolve) => setTimeout(resolve, 500));
                yield {
                  status: "searching",
                  queries: [...queryStates],
                } satisfies SearchAgentOutput;

                if (queryStates.every((q) => q.status === "complete")) break;
              }

              clearInterval(pollInterval);
              await Promise.all(searchPromises);

              yield {
                status: "complete",
                queries: [...queryStates],
              } satisfies SearchAgentOutput;
            },
          }),
        },
        stopWhen: stepCountIs(20),
      });

      writer.merge(result.toUIMessageStream());
    },
  });

  return createUIMessageStreamResponse({
    stream,
  });
}
