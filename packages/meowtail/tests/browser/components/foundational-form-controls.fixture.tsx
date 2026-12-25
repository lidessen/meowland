import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../../src/components/field";
import {
  Fieldset,
  FieldsetContent,
  FieldsetDescription,
  FieldsetLegend,
} from "../../../src/components/fieldset";
import {
  NativeSelect,
  NativeSelectOption,
  createNativeSelectController,
} from "../../../src/components/native-select";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
  NumberInputValue,
  createNumberInputController,
} from "../../../src/components/number-input";
import { SearchInput, createSearchInputController } from "../../../src/components/search-input";
import {
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "../../../src/components/select";
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
  SliderValue,
  createSliderController,
} from "../../../src/components/slider";
import { Textarea, createTextareaController } from "../../../src/components/textarea";
import { defineMeowtailTheme, standardOptions } from "../../../src/theme";

export interface MountOptions {
  scheme?: "light" | "dark";
  density?: "comfortable" | "compact";
  direction?: "ltr" | "rtl";
}

export interface UpdateControls {
  scheme?: "light" | "dark";
  density?: "comfortable" | "compact";
  error?: string;
  fieldsetDisabled?: boolean;
  resetThenWrite?: boolean;
}

export function mountFoundationalFormControls({
  scheme = "light",
  density = "comfortable",
  direction = "ltr",
}: MountOptions = {}) {
  const theme = defineMeowtailTheme();
  const host = document.getElementById("host")!;
  host.dir = direction;

  let currentScheme = scheme;
  let currentDensity = density;
  const applyTheme = () => {
    for (const [name, value] of Object.entries(
      themeAttributes(
        theme,
        standardOptions.select({ scheme: currentScheme, density: currentDensity }),
      ),
    ))
      host.setAttribute(name, value);
  };
  applyTheme();
  const stylesheet = document.createElement("style");
  stylesheet.textContent = theme.cssText;
  document.head.append(stylesheet);

  const errorMessage = signal("");
  const fieldsetDisabled = signal(false);

  const textareaCtrl = createTextareaController();
  const searchCtrl = createSearchInputController();
  const numberCtrl = createNumberInputController();
  const sliderCtrl = createSliderController();
  const selectCtrl = createNativeSelectController();

  let form: HTMLFormElement | undefined;

  createWebRenderer(createRuntime()).render(
    <div>
      <form
        id="controls-form"
        ref={(el: HTMLFormElement) => {
          form = el;
        }}
      >
        <button type="reset">Reset form</button>
      </form>

      <Fieldset disabled={fieldsetDisabled}>
        <FieldsetLegend>Workspace preferences</FieldsetLegend>
        <FieldsetDescription>Applies to all fields below.</FieldsetDescription>
        <FieldsetContent>
          <Field>
            <FieldLabel>Notes</FieldLabel>
            <FieldDescription>Multiline release summary.</FieldDescription>
            <FieldError>{errorMessage}</FieldError>
            <FieldControl>
              <Textarea
                form="controls-form"
                name="notes"
                defaultValue="initial notes"
                controller={textareaCtrl}
              />
            </FieldControl>
          </Field>

          <Field>
            <FieldLabel>Search</FieldLabel>
            <FieldDescription>Filter matching records.</FieldDescription>
            <FieldError>{errorMessage}</FieldError>
            <FieldControl>
              <SearchInput
                form="controls-form"
                name="query"
                defaultValue="initial query"
                controller={searchCtrl}
              />
            </FieldControl>
          </Field>

          <Field>
            <FieldLabel>Limit</FieldLabel>
            <FieldDescription>Maximum items per page.</FieldDescription>
            <FieldError>{errorMessage}</FieldError>
            <FieldControl>
              <NumberInput
                form="controls-form"
                name="limit"
                defaultValue={10}
                min={0}
                max={100}
                controller={numberCtrl}
              >
                <NumberInputDecrement />
                <NumberInputControl />
                <NumberInputIncrement />
                <NumberInputValue />
              </NumberInput>
            </FieldControl>
          </Field>

          <Field>
            <FieldLabel>Volume</FieldLabel>
            <FieldDescription>Notification level.</FieldDescription>
            <FieldError>{errorMessage}</FieldError>
            <FieldControl>
              <Slider
                form="controls-form"
                name="volume"
                defaultValue={30}
                min={0}
                max={100}
                controller={sliderCtrl}
              >
                <SliderControl />
                <SliderTrack>
                  <SliderThumb />
                </SliderTrack>
                <SliderValue />
              </Slider>
            </FieldControl>
          </Field>

          <Field>
            <FieldLabel>Mode</FieldLabel>
            <FieldDescription>Execution profile.</FieldDescription>
            <FieldError>{errorMessage}</FieldError>
            <FieldControl>
              <NativeSelect
                form="controls-form"
                name="mode"
                defaultValue="fast"
                controller={selectCtrl}
              >
                <NativeSelectOption value="fast">Fast</NativeSelectOption>
                <NativeSelectOption value="balanced">Balanced</NativeSelectOption>
                <NativeSelectOption value="thorough">Thorough</NativeSelectOption>
              </NativeSelect>
            </FieldControl>
          </Field>
        </FieldsetContent>
      </Fieldset>

      <section aria-label="State specimens">
        <Textarea aria-label="Read-only notes" defaultValue="locked note" readOnly />

        <NumberInput defaultValue={4} readOnly>
          <NumberInputDecrement />
          <NumberInputControl aria-label="Read-only limit" />
          <NumberInputIncrement />
        </NumberInput>

        <NumberInput defaultValue={4} disabled>
          <NumberInputDecrement />
          <NumberInputControl aria-label="Disabled limit" />
          <NumberInputIncrement />
        </NumberInput>

        <NativeSelect aria-label="Read-only mode" defaultValue="fast" readOnly>
          <NativeSelectOption value="fast">Fast</NativeSelectOption>
          <NativeSelectOption value="slow">Slow</NativeSelectOption>
        </NativeSelect>

        <Select
          aria-label="Read-only choice"
          items={[
            { value: "fast", label: "Fast" },
            { value: "slow", label: "Slow" },
          ]}
          defaultValue="fast"
          readOnly
        >
          <SelectTrigger>
            <SelectValue />
            <SelectIndicator />
          </SelectTrigger>
          <SelectContent>
            <SelectList />
          </SelectContent>
        </Select>

        <Select
          aria-label="Empty choice"
          items={[
            { value: "fast", label: "Fast" },
            { value: "slow", label: "Slow" },
          ]}
          labels={{ placeholder: "Pick a mode" }}
        >
          <SelectTrigger>
            <SelectValue />
            <SelectIndicator />
          </SelectTrigger>
          <SelectContent>
            <SelectList />
          </SelectContent>
        </Select>

        <Select
          aria-label="Selected choice"
          items={[
            { value: "fast", label: "Fast" },
            { value: "slow", label: "Slow" },
          ]}
          defaultValue="fast"
        >
          <SelectTrigger>
            <SelectValue />
            <SelectIndicator />
          </SelectTrigger>
          <SelectContent>
            <SelectList />
          </SelectContent>
        </Select>

        <NativeSelect aria-label="Disabled mode" defaultValue="fast" disabled>
          <NativeSelectOption value="fast">Fast</NativeSelectOption>
          <NativeSelectOption value="slow">Slow</NativeSelectOption>
        </NativeSelect>

        <button type="button" id="before-multiple">
          Before multiple
        </button>
        <NativeSelect aria-label="Multiple modes" multiple size={3} defaultValue={["alpha"]}>
          <NativeSelectOption value="alpha">Alpha</NativeSelectOption>
          <NativeSelectOption value="beta">Beta</NativeSelectOption>
          <NativeSelectOption value="gamma">Gamma</NativeSelectOption>
        </NativeSelect>

        <Slider defaultValue={30} readOnly>
          <SliderControl aria-label="Read-only volume" />
          <SliderTrack>
            <SliderThumb />
          </SliderTrack>
          <SliderValue />
        </Slider>
      </section>
    </div>,
    host,
  );

  Object.assign(window, {
    updateFoundationalFormControls(next: UpdateControls) {
      if (next.scheme !== undefined || next.density !== undefined) {
        currentScheme = next.scheme ?? currentScheme;
        currentDensity = next.density ?? currentDensity;
        applyTheme();
      }
      if (next.error !== undefined) errorMessage.value = next.error;
      if (next.fieldsetDisabled !== undefined) fieldsetDisabled.value = next.fieldsetDisabled;
      if (next.resetThenWrite) {
        form?.reset();
        textareaCtrl.setValue("after-reset");
        searchCtrl.setValue("after-reset");
        numberCtrl.setValue(77);
        sliderCtrl.setValue(80);
        selectCtrl.setValue("thorough");
      }
    },
  });
}

Object.assign(window, { mountFoundationalFormControls });
