import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { render } from "meowjsx/web";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Field,
  FieldControl,
  FieldLabel,
  Form,
  FormActions,
  Input,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemHeading,
  ItemLine,
  ItemTitle,
  Link,
  PageFrame,
  mountRegionLayout,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Separator,
  Stack,
  Text,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { GithubIcon } from "meowtail/icons";

/* Scenario data. The product panel is the host's own marketing copy. */
const highlights = [
  {
    title: "Every order in one queue",
    copy: "Pick, pack and ship from a single list, with the next step always on top.",
  },
  {
    title: "Numbers you can act on",
    copy: "Revenue, returns and stock levels refresh as orders come in.",
  },
  {
    title: "Built for teams",
    copy: "Give each person the access their job needs and nothing more.",
  },
] as const;

/**
 * Two columns: the sign-in form with provider buttons beside a panel that says what the product
 * is for. The columns stack on a narrow screen. The host owns authentication and the providers.
 */
export function SignInWithProduct() {
  const busy = signal(false);
  const status = signal<string | undefined>(undefined);
  return (
    <PageFrame variant="page" scrollOwner="layout">
      <Container width="wide">
        <div
          ref={(host: HTMLElement) => {
            // Two equal regions side by side; below the layout's minimum width they stack.
            const surface = mountRegionLayout(host, {
              areas: [["form", "panel"]],
              columns: ["fill", "fill"],
              rows: ["content"],
              gap: "panel",
              regions: { form: {}, panel: {} },
            });
            const mounts = [
              render(
                <Stack gap="section">
                  <PageHeader>
                    <PageHeaderCopy>
                      <PageHeaderTitle>Welcome back</PageHeaderTitle>
                      <PageHeaderDescription>Sign in to manage your store.</PageHeaderDescription>
                    </PageHeaderCopy>
                  </PageHeader>
                  <Stack gap="group">
                    <Button variant="outline">
                      <GithubIcon />
                      Continue with GitHub
                    </Button>
                    <Button variant="outline">
                      <Icon name="message-square" />
                      Continue with a magic link
                    </Button>
                  </Stack>
                  <Separator />
                  <Form
                    labels={{ submit: "Sign in", busy: "Signing in…" }}
                    busy={busy}
                    status={status}
                    onSubmit={(data) => {
                      status.value = undefined;
                      busy.value = true;
                      setTimeout(() => {
                        busy.value = false;
                        status.value = `Signed in as ${data.get("email")}.`;
                      }, 800);
                    }}
                  >
                    <Field>
                      <FieldLabel>Work email</FieldLabel>
                      <FieldControl>
                        <Input name="email" type="email" autoComplete="email" required />
                      </FieldControl>
                    </Field>
                    <Field>
                      <FieldLabel>Password</FieldLabel>
                      <FieldControl>
                        <Input
                          name="password"
                          type="password"
                          autoComplete="current-password"
                          required
                        />
                      </FieldControl>
                    </Field>
                    <FormActions />
                  </Form>
                  <Text variant="secondary">
                    No account yet? <Link href="#create-account">Start a free trial</Link>
                  </Text>
                </Stack>,
                surface.regions.form!,
              ),
              render(
                <Card>
                  <CardHeader>
                    <CardTitle>Run your store from one place</CardTitle>
                    <CardDescription>
                      Northwind brings orders, stock and customers together, so a small team can run
                      a busy shop.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ItemGroup>
                      {highlights.map((highlight) => (
                        <Item>
                          <ItemLine>
                            <ItemContent>
                              <ItemHeading>
                                <ItemTitle>{highlight.title}</ItemTitle>
                              </ItemHeading>
                              <ItemDescription>{highlight.copy}</ItemDescription>
                            </ItemContent>
                          </ItemLine>
                        </Item>
                      ))}
                    </ItemGroup>
                  </CardContent>
                </Card>,
                surface.regions.panel!,
              ),
            ];
            return () => {
              for (const mount of mounts) mount.unmount();
              surface.dispose();
            };
          }}
        />
      </Container>
    </PageFrame>
  );
}
