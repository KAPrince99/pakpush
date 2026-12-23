export function AgentReplyBubble() {
  return (
    <div
      role="status"
      aria-label="Agent is replying"
      className="mr-auto mt-1 flex w-fit max-w-[85%] items-center gap-1.5 border border-border px-3 py-2"
    >
      <span className="agent-reply-dot h-1.5 w-1.5 bg-muted" />
      <span className="agent-reply-dot h-1.5 w-1.5 bg-muted" />
      <span className="agent-reply-dot h-1.5 w-1.5 bg-muted" />
    </div>
  );
}
