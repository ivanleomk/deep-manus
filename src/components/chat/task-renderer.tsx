import {
  Task,
  TaskContent,
  TaskItem,
  TaskTrigger,
} from "@/components/ai-elements/task";
import { Response } from "@/components/ai-elements/response";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { BotIcon, MessageSquareIcon, FileTextIcon } from "lucide-react";
import { QueryState } from "@/types/chat";
import { useEffect, useState } from "react";

interface TaskRendererProps {
  query: QueryState;
  index: number;
  onFilePreview: (fileUrl: string, fileName: string) => void;
}

const CUTE_MESSAGES = [
  "bloop beep ",
  "thinking hard... ",
  "crunching data...",
  "consulting the oracles..",
  "doing the magic... ",
  "processing thoughts... ",
  "working on it... ",
  "almost there... ",
  "spinning up the engines...",
  "searching for answers...",
  "analyzing everything... ",
  "summoning ideas... ",
  "gathering insights... ",
  "feeding the hamsters...",
  "pouring another cup of coffee...",
  "organizing brainwaves...",
  "optimizing data flows...",
  "riding the information superhighway...",
  "harnessing tiny robots...",
];

function Timer({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const timerInterval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 100);

    const messageInterval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % CUTE_MESSAGES.length);
    }, 5000);

    return () => {
      clearInterval(timerInterval);
      clearInterval(messageInterval);
    };
  }, [startTime]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="font-mono">{formatTime(elapsed)}</span>
      <span className="animate-pulse">{CUTE_MESSAGES[messageIndex]}</span>
    </div>
  );
}

export function TaskRenderer({
  query,
  index,
  onFilePreview,
}: TaskRendererProps) {
  const { mode, status, result, shareUrl } = query;
  const taskTitle = `${mode === "agent" ? "Agent" : "Chat"}: ${query.query}`;
  const Icon = mode === "agent" ? BotIcon : MessageSquareIcon;
  const [startTime] = useState(Date.now());

  return (
    <Task key={index} defaultOpen>
      <TaskTrigger title={taskTitle}>
        <div className="flex w-full cursor-pointer items-center gap-2 text-muted-foreground text-sm transition-colors hover:text-foreground">
          <Icon className="size-4" />
          <p className="text-sm">{taskTitle}</p>
          <div className="ml-auto">
            {status === "complete" && (
              <span className="text-xs text-green-600">Complete</span>
            )}
            {status === "active" && (
              <span className="text-xs text-blue-600">Active</span>
            )}
            {status === "initializing" && (
              <span className="text-xs text-yellow-600">Initializing</span>
            )}
          </div>
        </div>
      </TaskTrigger>
      <TaskContent>
        {status === "initializing" ? (
          <TaskItem>
            <Shimmer>
              {mode === "agent"
                ? `Initialising Manus Agent to figure out ${query.query}`
                : `Asking Manus about ${query.query}`}
            </Shimmer>
          </TaskItem>
        ) : status === "active" ? (
          <>
            <TaskItem>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium">
                    {mode === "agent"
                      ? "Agent running in sandbox"
                      : "Processing query"}
                  </span>
                  {shareUrl && (
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:underline text-xs"
                    >
                      [view task progress]
                    </a>
                  )}
                </div>
                <Timer startTime={startTime} />
              </div>
            </TaskItem>
            {result && result.length > 0 && (
              <TaskResults results={result} onFilePreview={onFilePreview} />
            )}
          </>
        ) : status === "complete" && result ? (
          <>
            <TaskResults results={result} onFilePreview={onFilePreview} />
            {shareUrl && (
              <TaskItem>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 hover:underline"
                >
                  View Task →
                </a>
              </TaskItem>
            )}
          </>
        ) : null}
      </TaskContent>
    </Task>
  );
}

interface TaskResultsProps {
  results: Array<{
    text: string;
    fileUrl?: string;
    fileName?: string;
  }>;
  onFilePreview: (fileUrl: string, fileName: string) => void;
}

function TaskResults({ results, onFilePreview }: TaskResultsProps) {
  return (
    <>
      {results.map((msg, msgIdx) => (
        <div key={msgIdx}>
          {msg.text && (
            <TaskItem>
              <div className="prose prose-sm max-w-none">
                <Response>{msg.text}</Response>
              </div>
            </TaskItem>
          )}
          {msg.fileUrl && (
            <TaskItem>
              <button
                onClick={() =>
                  onFilePreview(msg.fileUrl!, msg.fileName || "file")
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-secondary hover:bg-secondary/80 rounded border border-border transition-colors"
              >
                <FileTextIcon className="size-3" />
                {msg.fileName || "file"}
              </button>
            </TaskItem>
          )}
        </div>
      ))}
    </>
  );
}
