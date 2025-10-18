import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources";
import { SourceUrlPart } from "@/types/chat";

interface SourcesRendererProps {
  sources: SourceUrlPart[];
  messageId: string;
}

export function SourcesRenderer({ sources, messageId }: SourcesRendererProps) {
  if (sources.length === 0) return null;

  return (
    <Sources>
      <SourcesTrigger count={sources.length} />
      {sources.map((source, i) => (
        <SourcesContent key={`${messageId}-source-${i}`}>
          <Source href={source.url} title={source.url} />
        </SourcesContent>
      ))}
    </Sources>
  );
}
