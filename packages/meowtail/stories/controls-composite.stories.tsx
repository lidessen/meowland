import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxList,
  ComboboxTrigger,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  FormActions,
  Input,
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  type ComboboxItemData,
  type SelectItemData,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { Measure, Note, Specimen, Specimens } from "./specimen";

const defaultFilterStatus = "pending-owner-review";

const filterStatuses: readonly SelectItemData[] = [
  { value: "all", label: "All rollout statuses" },
  {
    value: "pending-owner-review",
    label: "Awaiting regional owner review before production rollout",
  },
  {
    value: "canary-health-checks",
    label: "Running canary health checks across primary edge clusters",
  },
  { value: "completed", label: "Completed" },
];

const regionOptions: readonly SelectItemData[] = [
  {
    value: "us-east-1-prod",
    label: "US East (N. Virginia) — primary production gateway cluster with multi-AZ failover",
  },
  {
    value: "eu-west-1-prod",
    label: "EU West (Ireland) — regional production gateway cluster for regulated workloads",
  },
  {
    value: "ap-northeast-1-dr",
    label: "AP Northeast (Tokyo) — warm standby disaster recovery gateway cluster",
  },
];

const ownerServices: readonly ComboboxItemData[] = [
  { value: "us-east-1-prod-gateway-alpha", label: "us-east-1-prod-gateway-alpha" },
  { value: "us-east-1-prod-gateway-beta", label: "us-east-1-prod-gateway-beta" },
  { value: "us-east-1-prod-gateway-metrics", label: "us-east-1-prod-gateway-metrics" },
  { value: "eu-west-1-prod-gateway-alpha", label: "eu-west-1-prod-gateway-alpha" },
  { value: "eu-west-1-prod-gateway-canary", label: "eu-west-1-prod-gateway-canary" },
];

const approvalTiers: readonly SelectItemData[] = [
  {
    value: "tier-1-change-board",
    label: "Tier 1 — change board sign-off required before traffic shift",
  },
  {
    value: "tier-2-service-owner",
    label: "Tier 2 — service owner approval",
  },
];

const archivePolicies: readonly SelectItemData[] = [
  { value: "retain-365", label: "Retain deployment audit records for 365 days" },
  { value: "retain-90", label: "Retain deployment audit records for 90 days" },
];

function filterOwnerServices(query: string): readonly ComboboxItemData[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return ownerServices;
  return ownerServices.filter(
    (item) =>
      item.value.toLowerCase().includes(needle) ||
      (item.label ?? "").toLowerCase().includes(needle),
  );
}

export const ControlsCompositeStory = defineStory({
  id: "controls-composite",
  title: "Controls Composite · Filter bar and form",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "Exercises Input, Select, and Combobox together in a compact wrapping filter bar and a narrow regular form with validation, read-only, and disabled states.",
  covers: [
    "compact filter bar",
    "Select long label truncation",
    "Combobox host-side filtering",
    "invalid FieldError states",
    "readOnly Input and Select",
    "disabled Select",
  ],
  render() {
    const filterKeyword = signal("");
    const filterStatus = signal<string | null>(defaultFilterStatus);
    const filterOwner = signal<string | null>(null);
    const filterOwnerQuery = signal("");
    const filterOwnerItems = derived(() => filterOwnerServices(filterOwnerQuery.value));
    const filterSummary = derived(() => {
      const keyword = filterKeyword.value.trim() || "any";
      const statusLabel =
        filterStatuses.find((item) => item.value === filterStatus.value)?.label ?? "none";
      const owner = filterOwner.value ?? "any";
      return `Active filters — keyword: ${keyword} · status: ${statusLabel} · owner: ${owner}`;
    });

    const formRegion = signal<string | null>(null);
    const formRegionInvalid = signal(true);
    const formOwner = signal<string | null>(null);
    const formOwnerQuery = signal("");
    const formOwnerInvalid = signal(true);
    const formOwnerItems = derived(() => filterOwnerServices(formOwnerQuery.value));
    const formStatus = signal<string | undefined>(undefined);
    const formNotice = signal("");

    return (
      <Specimens>
        <Specimen
          label="Compact filter bar"
          note="Wrapping flex row in the theme's compact density scope with long status truncation and host-filtered owner services."
        >
          <form
            className="workshop-filter-bar"
            data-meowcss-scope=""
            data-option-meowtail-density="compact"
            onSubmit={(event: SubmitEvent) => event.preventDefault()}
            onReset={() => {
              filterKeyword.value = "";
              filterStatus.value = defaultFilterStatus;
              filterOwner.value = null;
              filterOwnerQuery.value = "";
            }}
          >
            <div className="workshop-filter-field">
              <Input
                id="composite-filter-keyword"
                type="search"
                aria-label="Filter keyword"
                placeholder="Search rollouts or tags"
                value={filterKeyword}
                onValueChange={(next) => {
                  filterKeyword.value = next;
                }}
              />
            </div>
            <div className="workshop-filter-field">
              <Select
                id="composite-filter-status"
                aria-label="Rollout status"
                value={filterStatus}
                onValueChange={(next) => {
                  filterStatus.value = next;
                }}
                items={filterStatuses}
              >
                <SelectTrigger>
                  <SelectValue />
                  <SelectIndicator />
                </SelectTrigger>
                <SelectContent>
                  <SelectList />
                </SelectContent>
              </Select>
            </div>
            <div className="workshop-filter-field">
              <Combobox
                id="composite-filter-owner"
                aria-label="Owner service"
                value={filterOwner}
                onValueChange={(next) => {
                  filterOwner.value = next;
                  filterOwnerQuery.value = "";
                }}
                onInputValueChange={(next) => {
                  filterOwnerQuery.value = next;
                  if (next === "") filterOwner.value = null;
                }}
                items={filterOwnerItems}
              >
                <ComboboxInput placeholder="Filter owner service" />
                <ComboboxTrigger>
                  <Icon name="chevron-down" />
                </ComboboxTrigger>
                <ComboboxContent>
                  <ComboboxList />
                  <ComboboxEmpty>No matching owner services</ComboboxEmpty>
                </ComboboxContent>
              </Combobox>
            </div>
            <Button type="reset" variant="quiet">
              Reset
            </Button>
          </form>
          <Note role="status">{filterSummary}</Note>
        </Specimen>

        <Specimen
          label="Regular form"
          note="Stacked fields comparing resting, long value, invalid, read-only, and disabled states."
        >
          <Measure width="narrow">
            <Form
              labels={{ submit: "Save changes", cancel: "Cancel" }}
              status={formStatus}
              onCancel={() => {
                formStatus.value = undefined;
                formNotice.value = "Cancelled; current draft values remain in place.";
              }}
              onSubmit={(data) => {
                formNotice.value = "";
                const alias = String(data.get("alias") || "unnamed");
                const region = String(data.get("region") || "none");
                const owner = String(data.get("owner") || "none");
                formStatus.value = `Saved ${alias} for ${owner} in ${region}.`;
              }}
            >
              <Field>
                <FieldLabel>Service alias</FieldLabel>
                <FieldDescription>Short lowercase identifier shown in alerts.</FieldDescription>
                <FieldControl>
                  <Input id="composite-form-alias" name="alias" placeholder="e.g. gateway-alpha" />
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Deployment endpoint</FieldLabel>
                <FieldDescription>
                  Full hostname used by regional readiness checks.
                </FieldDescription>
                <FieldControl>
                  <Input
                    id="composite-form-endpoint"
                    name="endpoint"
                    defaultValue="https://us-east-1-prod-gateway-alpha.internal.example.com/v2/health/readiness-check"
                  />
                </FieldControl>
              </Field>
              <Field invalid={formRegionInvalid}>
                <FieldLabel>Target region</FieldLabel>
                <FieldControl>
                  <Select
                    id="composite-form-region"
                    name="region"
                    required
                    value={formRegion}
                    onValueChange={(next) => {
                      formRegion.value = next;
                      formRegionInvalid.value = next === null;
                    }}
                    items={regionOptions}
                  >
                    <SelectTrigger>
                      <SelectValue />
                      <SelectIndicator />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectList />
                    </SelectContent>
                  </Select>
                </FieldControl>
                <FieldError hidden={derived(() => !formRegionInvalid.value)}>
                  Select a target region to continue.
                </FieldError>
              </Field>
              <Field invalid={formOwnerInvalid}>
                <FieldLabel>Owner service</FieldLabel>
                <FieldDescription>
                  Filter by region prefix or service suffix, then choose an exact match.
                </FieldDescription>
                <FieldControl>
                  <Combobox
                    id="composite-form-owner"
                    name="owner"
                    required
                    value={formOwner}
                    onValueChange={(next) => {
                      formOwner.value = next;
                      formOwnerInvalid.value = next === null;
                      formOwnerQuery.value = "";
                    }}
                    onInputValueChange={(next) => {
                      formOwnerQuery.value = next;
                      if (next === "") {
                        formOwner.value = null;
                        formOwnerInvalid.value = true;
                      }
                    }}
                    items={formOwnerItems}
                  >
                    <ComboboxInput placeholder="Select owner service" />
                    <ComboboxTrigger>
                      <Icon name="chevron-down" />
                    </ComboboxTrigger>
                    <ComboboxContent>
                      <ComboboxList />
                      <ComboboxEmpty>No matching owner services</ComboboxEmpty>
                    </ComboboxContent>
                  </Combobox>
                </FieldControl>
                <FieldError hidden={derived(() => !formOwnerInvalid.value)}>
                  Choose an owner service from the list.
                </FieldError>
              </Field>
              <Field>
                <FieldLabel>Change ticket</FieldLabel>
                <FieldControl>
                  <Input
                    id="composite-form-ticket"
                    name="ticket"
                    readOnly
                    defaultValue="CHG-2073-prod-gateway-rollout"
                  />
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Approval tier</FieldLabel>
                <FieldControl>
                  <Select
                    id="composite-form-tier"
                    name="tier"
                    readOnly
                    defaultValue="tier-1-change-board"
                    items={approvalTiers}
                  >
                    <SelectTrigger>
                      <SelectValue />
                      <SelectIndicator />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectList />
                    </SelectContent>
                  </Select>
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Archive policy</FieldLabel>
                <FieldControl>
                  <Select
                    id="composite-form-archive"
                    name="archive"
                    disabled
                    defaultValue="retain-365"
                    items={archivePolicies}
                  >
                    <SelectTrigger>
                      <SelectValue />
                      <SelectIndicator />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectList />
                    </SelectContent>
                  </Select>
                </FieldControl>
              </Field>
              <FormActions />
            </Form>
            <Note role="status">{formNotice}</Note>
          </Measure>
        </Specimen>
      </Specimens>
    );
  },
});
