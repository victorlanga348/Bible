import { BibleChat } from './bible-chat';

interface AssistantViewProps {
  studyId?: string;
  studyVersion: number;
  reference: string;
}

export function AssistantView(props: AssistantViewProps) {
  return <div className="flex h-full min-h-0 w-full max-w-[76ch] flex-col gap-[1rem] mx-auto p-[1rem] sm:p-[1.5rem]">
    <h1 className="shrink-0 font-editorial-heading text-[clamp(1.5rem,1.35rem+0.8vw,2.2rem)] font-semibold">Assistente</h1>
    <BibleChat {...props} />
  </div>;
}
