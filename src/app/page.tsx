"use client";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  type PromptInputMessage,
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { GlobeIcon, FileTextIcon } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Loader } from "@/components/ai-elements/loader";
import { Response } from "@/components/ai-elements/response";
import { TextMessage } from "@/components/chat/message-renderer";
import { SourcesRenderer } from "@/components/chat/sources-renderer";
import { TaskRenderer } from "@/components/chat/task-renderer";
import {
  ChatMessage,
  MessagePart,
  SourceUrlPart,
  TextPart,
  ToolResultPart,
} from "@/types/chat";
import mockMessages from "../../mock.json";

const models = [
  {
    name: "GPT 4o",
    value: "openai/gpt-4o",
  },
];

const ChatBotDemo = () => {
  const [input, setInput] = useState("");
  const [model, setModel] = useState<string>(models[0].value);
  const [webSearch, setWebSearch] = useState(false);
  const [useMockData, setUseMockData] = useState(false);
  const [filePreview, setFilePreview] = useState<{
    open: boolean;
    content: string;
    fileName: string;
  }>({
    open: false,
    content: "",
    fileName: "",
  });
  const { messages, sendMessage, status, regenerate } = useChat();

  const displayMessages = useMockData
    ? (mockMessages as ChatMessage[])
    : (messages as any[]).map((msg) => ({
        id: msg.id,
        role: msg.role,
        parts:
          msg.parts ||
          (msg.content ? [{ type: "text", text: msg.content }] : []),
      }));

  const handleFilePreview = async (fileUrl: string, fileName: string) => {
    try {
      const response = await fetch(fileUrl);
      const content = await response.text();
      setFilePreview({ open: true, content, fileName });
    } catch (error) {
      console.error("Error fetching file:", error);
      setFilePreview({
        open: true,
        content: "Error loading file content",
        fileName,
      });
    }
  };

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);

    if (!(hasText || hasAttachments)) {
      return;
    }

    setUseMockData(false);
    sendMessage(
      {
        text: message.text || "Sent with attachments",
        files: message.files,
      },
      {
        body: {
          model: model,
          webSearch: webSearch,
        },
      }
    );
    setInput("");
  };

  const isToolResult = (part: MessagePart): part is ToolResultPart => {
    return (
      part.type.startsWith("tool-") &&
      part.type !== "dynamic-tool" &&
      "state" in part &&
      "input" in part
    );
  };

  const getSourceParts = (parts: MessagePart[]): SourceUrlPart[] => {
    return parts.filter(
      (part): part is SourceUrlPart => part.type === "source-url"
    );
  };

  const renderMessagePart = (
    message: ChatMessage,
    part: MessagePart,
    index: number
  ) => {
    if (part.type === "text") {
      const textPart = part as TextPart;
      const isLastMessage = index === displayMessages.length - 1;
      return (
        <TextMessage
          key={`${message.id}-${index}`}
          part={textPart}
          role={message.role}
          isLastMessage={isLastMessage}
          onRegenerate={regenerate}
        />
      );
    }

    if (isToolResult(part)) {
      const queries =
        part.state === "output-available" && part.output?.queries
          ? part.output.queries
          : [];

      return (
        <div key={`${message.id}-${index}`} className="space-y-8">
          {queries.map((query, queryIdx) => (
            <TaskRenderer
              key={queryIdx}
              query={query}
              index={queryIdx}
              onFilePreview={handleFilePreview}
            />
          ))}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="max-w-6xl mx-auto p-6 relative size-full h-screen">
      <div className="flex flex-col h-full">
        <Conversation className="h-full">
          <ConversationContent>
            {displayMessages.map((message) => {
              const sources = getSourceParts(message.parts);

              return (
                <div key={message.id} className="space-y-8 mb-8">
                  {message.role === "assistant" && sources.length > 0 && (
                    <SourcesRenderer sources={sources} messageId={message.id} />
                  )}
                  {message.parts.map((part: MessagePart, i: number) =>
                    renderMessagePart(message, part, i)
                  )}
                </div>
              );
            })}
            {status === "submitted" && <Loader />}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <Sheet
          open={filePreview.open}
          onOpenChange={(open) => setFilePreview({ ...filePreview, open })}
        >
          <SheetContent
            side="right"
            className="w-[800px] sm:w-[1000px] sm:max-w-[80vw] flex flex-col p-0"
          >
            <SheetHeader className="px-6 py-5 border-b bg-muted/30 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-md">
                  <FileTextIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <SheetTitle className="text-lg font-semibold">
                    {filePreview.fileName}
                  </SheetTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Markdown File
                  </p>
                </div>
              </div>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto">
              <div className="px-6 py-6">
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <Response>{filePreview.content}</Response>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <PromptInput
          onSubmit={handleSubmit}
          className="mt-4"
          globalDrop
          multiple
        >
          <PromptInputBody>
            <PromptInputAttachments>
              {(attachment) => <PromptInputAttachment data={attachment} />}
            </PromptInputAttachments>
            <PromptInputTextarea
              onChange={(e) => setInput(e.target.value)}
              value={input}
            />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools>
              <PromptInputActionMenu>
                <PromptInputActionMenuTrigger />
                <PromptInputActionMenuContent>
                  <PromptInputActionAddAttachments />
                </PromptInputActionMenuContent>
              </PromptInputActionMenu>
              <PromptInputButton
                variant={webSearch ? "default" : "ghost"}
                onClick={() => setWebSearch(!webSearch)}
              >
                <GlobeIcon size={16} />
                <span>Search</span>
              </PromptInputButton>
              <PromptInputModelSelect
                onValueChange={(value) => {
                  setModel(value);
                }}
                value={model}
              >
                <PromptInputModelSelectTrigger>
                  <PromptInputModelSelectValue />
                </PromptInputModelSelectTrigger>
                <PromptInputModelSelectContent>
                  {models.map((model) => (
                    <PromptInputModelSelectItem
                      key={model.value}
                      value={model.value}
                    >
                      {model.name}
                    </PromptInputModelSelectItem>
                  ))}
                </PromptInputModelSelectContent>
              </PromptInputModelSelect>
            </PromptInputTools>
            <PromptInputSubmit disabled={!input && !status} status={status} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
};

export default ChatBotDemo;
