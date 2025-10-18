export type MessageRole = "user" | "assistant";

export interface SourceUrlPart {
  type: "source-url";
  url: string;
}

export interface TextPart {
  type: "text";
  text: string;
}

export interface ToolCallPart {
  type: "tool-call";
  toolCallId: string;
  toolName: string;
  args: {
    queries: Array<{
      query: string;
      mode: "agent" | "chat";
    }>;
  };
}

export interface QueryResult {
  role: string;
  text: string;
  fileUrl?: string;
  fileName?: string;
  mimeType?: string;
}

export interface QueryState {
  query: string;
  mode: "agent" | "chat";
  status: "pending" | "initializing" | "active" | "complete";
  result?: QueryResult[];
  taskTitle?: string;
  shareUrl?: string;
  taskId?: string;
}

export interface SearchAgentOutput {
  status: "searching" | "complete";
  queries: QueryState[];
}

export interface ToolResultPart {
  type: string;
  toolCallId?: string;
  toolName?: string;
  result?: string;
  state?: "output-available" | "pending";
  input?: {
    queries: Array<{
      query: string;
      mode: "agent" | "chat";
    }>;
  };
  output?: SearchAgentOutput;
}

export type MessagePart = SourceUrlPart | TextPart | ToolCallPart | ToolResultPart;

export interface ChatMessage {
  id: string;
  role: MessageRole;
  parts: MessagePart[];
}
