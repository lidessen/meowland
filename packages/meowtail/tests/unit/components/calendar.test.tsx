import { expect, test } from "bun:test";
import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Calendar, createCalendarController } from "../../../src/index";
import { monthWeeks, shiftDate, validDate } from "../../../src/internal/calendar-date";
import { mountComponent } from "./mount";

test("civil date arithmetic handles Gregorian leap years and year boundaries", () => {
  expect(shiftDate("2024-02-28", 1)).toBe("2024-02-29");
  expect(shiftDate("2024-02-29", 1)).toBe("2024-03-01");
  expect(shiftDate("1900-02-28", 1)).toBe("1900-03-01");
  expect(validDate("2000-02-29")).toBe(true);
  expect(validDate("2023-02-29")).toBe(false);
  expect(validDate("2024-02-29\n")).toBe(false);
  expect(shiftDate("2023-12-31", 1)).toBe("2024-01-01");
  expect(shiftDate("2024-01-01", -1)).toBe("2023-12-31");
  expect(shiftDate("0001-01-01", -1)).toBeUndefined();
  expect(shiftDate("9999-12-31", 1)).toBeUndefined();
});

test("month weeks keep both ends aligned with the requested first weekday", () => {
  const sunday = monthWeeks("2024-02", 0).flat();
  const monday = monthWeeks("2024-02", 1).flat();
  expect(sunday).toHaveLength(35);
  expect(sunday.slice(0, 5)).toEqual([
    "2024-01-28",
    "2024-01-29",
    "2024-01-30",
    "2024-01-31",
    "2024-02-01",
  ]);
  expect(sunday.slice(-3)).toEqual(["2024-02-29", "2024-03-01", "2024-03-02"]);
  expect(monday[0]).toBe("2024-01-29");
  expect(monday.at(-1)).toBe("2024-03-03");
});

test("controlled changes are cancelable and accepted requests still require a host write", async () => {
  const controller = createCalendarController();
  const value = signal<string | null>(null);
  const month = signal("2024-02");
  const requests: unknown[][] = [];
  const mounted = mountComponent(
    <Calendar
      value={value}
      month={month}
      today="2024-02-29"
      controller={controller}
      onValueChange={(date, details) => {
        requests.push([date, details.reason, details.source]);
        if (date === "2024-02-29") details.cancel();
      }}
      onMonthChange={(next, details) => {
        requests.push([next, details.reason]);
        details.cancel();
      }}
    />,
  );
  expect(requests).toEqual([]);
  expect(controller.setValue("2024-02-29")).toBe(false);
  expect(controller.setMonth("2024-03")).toBe(false);
  expect(controller.setValue("2024-02-28")).toBe(true);
  expect(requests).toEqual([
    ["2024-02-29", "imperative", "programmatic"],
    ["2024-03", "imperative"],
    ["2024-02-28", "imperative", "programmatic"],
  ]);
  expect(mounted.host.querySelector("[aria-selected=true]")).toBeNull();
  expect(mounted.host.querySelector("[data-slot=calendar-title]")?.textContent).toBe(
    "February 2024",
  );
  value.value = "2024-02-28";
  await Promise.resolve();
  expect(mounted.host.querySelector("[aria-selected=true]")?.textContent).toBe("28");
  mounted.unmount();
});

test("uncontrolled writes honor cancellation and live disabled rules", async () => {
  const controller = createCalendarController();
  const disabled = signal<(date: string) => boolean>((date) => date === "2024-02-28");
  const weekStart = signal<0 | 1>(0);
  const mounted = mountComponent(
    <Calendar
      defaultValue="2024-02-29"
      today="2024-02-29"
      controller={controller}
      weekStartsOn={weekStart}
      isDateDisabled={disabled}
      onValueChange={(date, details) => {
        if (date === null) details.cancel();
      }}
    />,
  );
  expect(controller.setValue(null)).toBe(false);
  expect(controller.setValue("2024-02-28")).toBe(false);
  disabled.value = () => false;
  weekStart.value = 1;
  expect(controller.setValue("2024-02-28")).toBe(true);
  await Promise.resolve();
  expect(mounted.host.querySelector("[aria-selected=true]")?.textContent).toBe("28");
  expect(mounted.host.querySelector("th")?.textContent).toBe("Mon");
  mounted.unmount();
});

test("controlled cross-month keyboard focus follows a committed month and respects cancellation", async () => {
  const month = signal("2024-02");
  const requests: string[] = [];
  const mounted = mountComponent(
    <Calendar
      month={month}
      today="2024-02-29"
      onMonthChange={(next, details) => {
        requests.push(details.source);
        if (requests.length === 1) details.cancel();
        else month.value = next;
      }}
    />,
  );
  const active = () => mounted.host.ownerDocument.activeElement;
  const day = (name: string) => mounted.host.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
  const feb29 = day("Thursday, February 29, 2024");
  const pressRight = () => {
    const KeyboardEvent = mounted.host.ownerDocument.defaultView!.KeyboardEvent;
    active()?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  };
  feb29.focus();
  pressRight();
  expect(active() === feb29).toBe(true);
  expect(month.value).toBe("2024-02");
  pressRight();
  expect(active()?.getAttribute("aria-label")).toBe("Friday, March 1, 2024");
  expect(requests).toEqual(["keyboard", "keyboard"]);
  month.value = "2024-04";
  await Promise.resolve();
  await Promise.resolve();
  expect(active()?.getAttribute("aria-label")).toBe("Monday, April 1, 2024");
  mounted.unmount();
});
