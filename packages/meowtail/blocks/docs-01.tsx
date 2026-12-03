import { h } from "meowjsx";
import { Text } from "meowtail";
import { DocsShell } from "./docs-shell";

export function AuthenticationGuide() {
  return (
    <DocsShell
      siteTitle="Harbor Docs"
      navigationLabel="Guides"
      navigation={[
        {
          id: "start",
          label: "Getting started",
          items: [
            { id: "intro", label: "Introduction", href: "#intro" },
            { id: "install", label: "Installation", href: "#install" },
          ],
        },
        {
          id: "guides",
          label: "Guides",
          items: [
            { id: "auth", label: "Authentication", href: "#auth" },
            { id: "webhooks", label: "Webhooks", href: "#webhooks" },
          ],
        },
      ]}
      activeId="auth"
      title="Authentication"
      description="Sign requests with an API key, and rotate keys without downtime."
      sectionTitle="Create a key"
      outlineLabel="On this page"
      outline={[
        {
          label: "On this page",
          items: [
            { id: "create", label: "Create a key", href: "#create" },
            { id: "rotate", label: "Rotate a key", href: "#rotate" },
            { id: "revoke", label: "Revoke a key", href: "#revoke" },
          ],
        },
      ]}
    >
      <Text>
        Open the dashboard, choose API keys and select Create key. Copy the secret straight away: it
        is shown once and stored only as a hash.
      </Text>
    </DocsShell>
  );
}
