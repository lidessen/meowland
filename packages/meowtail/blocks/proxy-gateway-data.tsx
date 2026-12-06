import { h, type Child } from "meowjsx";
import { Icon, Status } from "meowtail";
import { ConsoleShell } from "./console-shell";

export const destinations = [
  { id: "requests", label: "Requests", href: "#requests", icon: <Icon name="history" /> },
  { id: "gateway", label: "Gateway", href: "#gateway", icon: <Icon name="gauge" /> },
  { id: "rules", label: "Rules", href: "#rules", icon: <Icon name="list-checks" /> },
  { id: "daemon", label: "Daemon", href: "#daemon", icon: <Icon name="terminal" /> },
];
export const navigation = destinations.map((item) => ({ id: item.id, items: [item] }));
export const exchanges = [
  {
    id: "1",
    method: "POST",
    url: "https://api.openai.com/v1/responses",
    status: 200,
    duration: "842 ms",
    headers: "content-type: application/json\nx-request-id: req_83c",
    request: '{ "model": "gpt-4.1", "input": "Hello" }',
    response: '{ "output": "Hello!", "usage": { "total_tokens": 18 } }',
    verdict: "Replay available",
  },
  {
    id: "2",
    method: "POST",
    url: "https://api.anthropic.com/v1/messages",
    status: 429,
    duration: "126 ms",
    headers: "content-type: application/json\nretry-after: 60",
    request: '{ "model": "claude-sonnet-4", "max_tokens": 256 }',
    response: '{ "error": "rate_limit_error" }',
    verdict: "Rate limited",
  },
  {
    id: "3",
    method: "GET",
    url: "https://api.deepseek.com/models",
    status: 200,
    duration: "203 ms",
    headers: "content-type: application/json",
    request: "{}",
    response: '{ "data": [{ "id": "deepseek-chat" }] }',
    verdict: "Replay available",
  },
];
export const providers = [
  { name: "OpenAI Responses", value: 68, detail: "68% remaining" },
  { name: "Anthropic", value: 42, detail: "42% remaining" },
  { name: "DeepSeek", value: 91, detail: "91% remaining" },
];
export const routes = [
  { name: "OpenAI Responses", target: "OpenAI", fallback: "DeepSeek" },
  { name: "Anthropic", target: "Anthropic", fallback: "DeepSeek" },
  { name: "Claude Code Offload", target: "DeepSeek", fallback: "Anthropic" },
];
export const rules = [
  { id: "scrub-oauth", scope: "Request headers", yaml: "match: authorization\naction: redact" },
  { id: "rewrite-host", scope: "Host", yaml: "match: api.example.com\naction: rewrite-host" },
  { id: "rate-limit-guard", scope: "Response", yaml: "match: status == 429\naction: cooldown" },
  { id: "offload-claude", scope: "Gateway", yaml: "match: claude-code\naction: offload" },
];
export const gatewayShell = (activeId: string, title: string, children: Child) => (
  <ConsoleShell
    workspace="Crabbro"
    navigationLabel="Proxy and gateway"
    navigation={navigation}
    tabs={destinations}
    activeId={activeId}
    title={title}
    footer={<Status status="success">Daemon running</Status>}
  >
    {children}
  </ConsoleShell>
);
