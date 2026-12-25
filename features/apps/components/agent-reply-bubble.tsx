export function AgentReplyBubble() {
  return (
    <div
      role="status"
      aria-label="Agent is replying"
      className="flex w-fit items-center gap-1.5 py-1"
    >
      <span className="agent-reply-dot h-1.5 w-1.5 rounded-full bg-muted" />
      <span className="agent-reply-dot h-1.5 w-1.5 rounded-full bg-muted" />
      <span className="agent-reply-dot h-1.5 w-1.5 rounded-full bg-muted" />
    </div>
  );
}
