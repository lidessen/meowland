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

/** Every visible and accessible string of the form, with its English default. */
const defaultWords = {
  sourceLabel: "API Key source",
  storedOption: "Enter an API key",
  environmentOption: "Use an environment variable",
  environmentLabel: "Environment variable name",
  environmentHelp:
    "Stores only the variable name reference; never copies the key. Reads the service runtime environment, independent of the browser machine.",
  environmentPlaceholder: "For example, KIMI_API_KEY",
  check: "Check environment variable",
  variables: "Environment variables",
  runtimeNote: "Read from the WorkCell runtime environment",
  runtime: "At runtime",
  available: "Available",
  missing: "Not set",
  savedTitle: "Saved API Key",
  savedHelp: "Kept in the credential store; never shown again.",
  saved: "Saved",
  replace: "Replace API Key",
  keyLabel: "API Key",
  keyHelp: "Saved to the credential store; never shown again after saving.",
  keep: "Keep the saved API Key",
};
export type CredentialSourceLabels = { [K in keyof typeof defaultWords]?: string };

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
  const word = (key: keyof typeof defaultWords) =>
    derived(() => unwrap(props.labels)?.[key] ?? defaultWords[key]);
  return (
    <Stack gap="group">
      <Field>
        <FieldLabel>{word("sourceLabel")}</FieldLabel>
        <FieldControl>
          <NativeSelect
            id={`${id}-source`}
            value={props.source}
            disabled={disabled}
            onValueChange={(next, details) => {
              if (next === "stored" || next === "environment") props.onSourceChange(next, details);
            }}
          >
            <NativeSelectOption value="stored">{word("storedOption")}</NativeSelectOption>
            <NativeSelectOption value="environment">{word("environmentOption")}</NativeSelectOption>
          </NativeSelect>
        </FieldControl>
      </Field>
      {props.source === "environment" ? (
        <Stack gap="group">
          <Field>
            <FieldLabel>{word("environmentLabel")}</FieldLabel>
            <FieldDescription>{word("environmentHelp")}</FieldDescription>
            <FieldControl>
              <Input
                id={`${id}-environment`}
                value={props.environmentName}
                disabled={disabled}
                autoComplete="off"
                list={`${id}-variables`}
                placeholder={word("environmentPlaceholder")}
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
            {word("check")}
          </Button>
          {props.variables?.length ? (
            // The host's check result: one row per variable, its state as the shared badge.
            <ListGroup aria-label={word("variables")}>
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
                        <ListRowDescription>{word("runtimeNote")}</ListRowDescription>
                      ) : null}
                    </ListRowCopy>
                    <ListRowStatus>
                      {variable.available === null ? (
                        <Status status="unknown">{word("runtime")}</Status>
                      ) : variable.available ? (
                        <Status status="success">{word("available")}</Status>
                      ) : (
                        <Status status="warning">{word("missing")}</Status>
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
                <ListRowTitle>{word("savedTitle")}</ListRowTitle>
              </ListRowHeading>
              <ListRowDescription>{word("savedHelp")}</ListRowDescription>
            </ListRowCopy>
            <ListRowStatus>
              <Status status="success">{word("saved")}</Status>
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
                {word("replace")}
              </Button>
            </ListRowActions>
          </ListRowLine>
        </ListRow>
      ) : (
        <Field>
          <FieldLabel>{word("keyLabel")}</FieldLabel>
          <FieldDescription>{word("keyHelp")}</FieldDescription>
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
              {word("keep")}
            </Button>
          ) : null}
        </Field>
      )}
      {props.status ? <span role="status">{props.status}</span> : null}
    </Stack>
  );
}
