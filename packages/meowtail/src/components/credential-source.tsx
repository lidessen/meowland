import { h } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Button } from "./button";
import { Field, FieldControl, FieldDescription, FieldLabel } from "./field";
import { Input } from "./input";
import {
  ListGroup,
  ListRow,
  ListRowActions,
  ListRowCopy,
  ListRowDescription,
  ListRowHeading,
  ListRowLine,
  ListRowStatus,
  ListRowTitle,
} from "./list-group";
import { NativeSelect, NativeSelectOption } from "./native-select";
import { Stack } from "./stack";
import { Status } from "./status";
import { type ChangeDetails, type InputChangeReason } from "../shared/change-details";
import { elementId } from "../shared/element-id";

export type CredentialSourceChangeReason = InputChangeReason;

export interface CredentialSourceLabels {
  /** The environment variable field's placeholder. Defaults to "For example, KIMI_API_KEY". */
  environmentPlaceholder?: string;
  /** The checked variables list's accessible name. Defaults to "Environment variables". */
  variables?: string;
}

export interface CredentialSourceProps {
  /** Base id for the ARIA references this component wires; generated when omitted. */
  id?: string;
  source: "stored" | "environment";
  environmentName: MaybeSignal<string>;
  apiKey: MaybeSignal<string>;
  keepStored: boolean;
  hasStored: boolean;
  disabled?: MaybeSignal<boolean>;
  variables?: { name: string; available: boolean | null }[];
  status?: string;
  /** Live accessible names and placeholder text. */
  labels?: MaybeSignal<CredentialSourceLabels>;
  onSourceChange: (
    source: "stored" | "environment",
    details: ChangeDetails<CredentialSourceChangeReason>,
  ) => void;
  onEnvironmentChange: (name: string, details: ChangeDetails<CredentialSourceChangeReason>) => void;
  onKeyChange: (value: string, details: ChangeDetails<CredentialSourceChangeReason>) => void;
  onReplace(): void;
  onKeep?(): void;
  onCheck(): void;
}

/** Controlled credential editor. Discovery and secret persistence belong to the host. */
export function CredentialSource(props: CredentialSourceProps) {
  const { id = elementId("credential-source"), disabled } = props;
  return (
    <Stack gap="group">
      <Field>
        <FieldLabel>API Key source</FieldLabel>
        <FieldControl>
          <NativeSelect
            id={`${id}-source`}
            value={props.source}
            disabled={disabled}
            onValueChange={(next, details) => {
              if (next === "stored" || next === "environment") props.onSourceChange(next, details);
            }}
          >
            <NativeSelectOption value="stored">Enter an API key</NativeSelectOption>
            <NativeSelectOption value="environment">Use an environment variable</NativeSelectOption>
          </NativeSelect>
        </FieldControl>
      </Field>
      {props.source === "environment" ? (
        <Stack gap="group">
          <Field>
            <FieldLabel>Environment variable name</FieldLabel>
            <FieldDescription>
              Stores only the variable name reference; never copies the key. Reads the service
              runtime environment, independent of the browser machine.
            </FieldDescription>
            <FieldControl>
              <Input
                id={`${id}-environment`}
                value={props.environmentName}
                disabled={disabled}
                autoComplete="off"
                list={`${id}-variables`}
                placeholder={derived(
                  () => unwrap(props.labels)?.environmentPlaceholder ?? "For example, KIMI_API_KEY",
                )}
                onValueChange={props.onEnvironmentChange}
              />
            </FieldControl>
          </Field>
          <datalist id={`${id}-variables`}>
            {props.variables?.map((variable) => (
              <option value={variable.name} />
            ))}
          </datalist>
          <Button
            type="button"
            variant="outline"
            style={{ alignSelf: "start" }}
            disabled={disabled}
            onClick={() => {
              if (!unwrap(disabled)) props.onCheck();
            }}
          >
            Check environment variable
          </Button>
          {props.variables?.length ? (
            // The host's check result: one row per variable, its state as the shared badge.
            <ListGroup
              aria-label={derived(() => unwrap(props.labels)?.variables ?? "Environment variables")}
            >
              {props.variables.map((variable) => (
                <ListRow>
                  <ListRowLine>
                    <ListRowCopy>
                      <ListRowHeading>
                        <ListRowTitle>
                          <code>{variable.name}</code>
                        </ListRowTitle>
                      </ListRowHeading>
                      {variable.available === null ? (
                        <ListRowDescription>
                          {variable.available === null
                            ? "Read from the WorkCell runtime environment"
                            : undefined}
                        </ListRowDescription>
                      ) : null}
                    </ListRowCopy>
                    <ListRowStatus>
                      {variable.available === null ? (
                        <Status status="unknown">At runtime</Status>
                      ) : variable.available ? (
                        <Status status="success">Available</Status>
                      ) : (
                        <Status status="warning">Not set</Status>
                      )}
                    </ListRowStatus>
                  </ListRowLine>
                </ListRow>
              ))}
            </ListGroup>
          ) : null}
        </Stack>
      ) : props.keepStored && props.hasStored ? (
        <ListRow>
          <ListRowLine>
            <ListRowCopy>
              <ListRowHeading>
                <ListRowTitle>{"Saved API Key"}</ListRowTitle>
              </ListRowHeading>
              <ListRowDescription>
                {"Kept in the credential store; never shown again."}
              </ListRowDescription>
            </ListRowCopy>
            <ListRowStatus>
              <Status status="success">Saved</Status>
            </ListRowStatus>
            <ListRowActions>
              <Button
                type="button"
                variant="outline"
                size="small"
                disabled={disabled}
                onClick={() => {
                  if (!unwrap(disabled)) props.onReplace();
                }}
              >
                Replace API Key
              </Button>
            </ListRowActions>
          </ListRowLine>
        </ListRow>
      ) : (
        <Field>
          <FieldLabel>API Key</FieldLabel>
          <FieldDescription>
            Saved to the credential store; never shown again after saving.
          </FieldDescription>
          <FieldControl>
            <Input
              id={`${id}-key`}
              type="password"
              value={props.apiKey}
              disabled={disabled}
              autoComplete="new-password"
              onValueChange={props.onKeyChange}
            />
          </FieldControl>
          {props.hasStored && props.onKeep ? (
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={() => {
                if (!unwrap(disabled)) props.onKeep?.();
              }}
            >
              Keep the saved API Key
            </Button>
          ) : null}
        </Field>
      )}
      {props.status ? <span role="status">{props.status}</span> : null}
    </Stack>
  );
}
