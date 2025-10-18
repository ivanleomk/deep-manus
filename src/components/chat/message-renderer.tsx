import { Fragment } from "react";
import { Message, MessageContent } from "@/components/ai-elements/message";
import { Response } from "@/components/ai-elements/response";
import { Action, Actions } from "@/components/ai-elements/actions";
import { CopyIcon, RefreshCcwIcon } from "lucide-react";
import { TextPart, MessageRole } from "@/types/chat";

interface TextMessageProps {
  part: TextPart;
  role: MessageRole;
  isLastMessage: boolean;
  onRegenerate: () => void;
}

export function TextMessage({ part, role, isLastMessage, onRegenerate }: TextMessageProps) {
  return (
    <Fragment>
      <Message from={role}>
        <MessageContent>
          <Response>{part.text}</Response>
        </MessageContent>
      </Message>
      {role === "assistant" && isLastMessage && (
        <Actions className="mt-2">
          <Action onClick={onRegenerate} label="Retry">
            <RefreshCcwIcon className="size-3" />
          </Action>
          <Action
            onClick={() => navigator.clipboard.writeText(part.text)}
            label="Copy"
          >
            <CopyIcon className="size-3" />
          </Action>
        </Actions>
      )}
    </Fragment>
  );
}
