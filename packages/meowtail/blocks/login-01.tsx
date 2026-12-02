import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Container,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  Form,
  FormActions,
  Input,
  Link,
  PageFrame,
  Text,
} from "meowtail";

/**
 * A sign-in card: email and password with native validation, a pending state while the host
 * checks the credentials and an error when it refuses them. The host owns authentication; this
 * block only decides how each state reads.
 */
export function SignInCard() {
  const busy = signal(false);
  const error = signal<string | undefined>(undefined);
  const status = signal<string | undefined>(undefined);
  return (
    <PageFrame variant="page" scrollOwner="layout">
      <Container width="narrow">
        <Card>
          <CardHeader>
            <CardTitle>Sign in to Northwind</CardTitle>
            <CardDescription>Welcome back. Enter your details to continue.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form
              labels={{ submit: "Sign in", busy: "Signing in…" }}
              busy={busy}
              error={error}
              status={status}
              onSubmit={(data) => {
                error.value = undefined;
                status.value = undefined;
                busy.value = true;
                // Stand-in for the host's request: the password "wrong" is refused.
                setTimeout(() => {
                  busy.value = false;
                  if (String(data.get("password")) === "wrong")
                    error.value =
                      "That email and password do not match. Try again or reset your password.";
                  else status.value = `Signed in as ${data.get("email")}.`;
                }, 800);
              }}
            >
              <Field>
                <FieldLabel>Email</FieldLabel>
                <FieldControl>
                  <Input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@company.com"
                  />
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Password</FieldLabel>
                <FieldDescription>
                  <Link href="#reset-password">Forgot your password?</Link>
                </FieldDescription>
                <FieldControl>
                  <Input name="password" type="password" autoComplete="current-password" required />
                </FieldControl>
              </Field>
              <Checkbox name="remember">
                <CheckboxInput />
                <CheckboxLabel>Keep me signed in on this device</CheckboxLabel>
              </Checkbox>
              <FormActions />
            </Form>
          </CardContent>
          <CardFooter>
            <Text variant="secondary">
              New to Northwind? <Link href="#create-account">Create an account</Link>
            </Text>
          </CardFooter>
        </Card>
      </Container>
    </PageFrame>
  );
}
