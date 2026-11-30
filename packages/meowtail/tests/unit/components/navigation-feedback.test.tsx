import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbCurrent,
  BreadcrumbSeparator,
  Alert,
  Skeleton,
  Spinner,
} from "../../../src/components";
import { AlertDescription } from "../../../src/components";

test("feedback and breadcrumb keep their semantic contracts without theme", () => {
  const web = createWebRenderer(createRuntime());
  expect(
    web.renderToHtml(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={(props) => <a {...props} href="/projects" />}>
              Project
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbCurrent>Current</BreadcrumbCurrent>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    ),
  ).toContain('<span aria-current="page" data-slot="breadcrumb-current">Current</span>');
  expect(
    web.renderToHtml(
      <Alert tone="danger">
        <AlertDescription>Handle later</AlertDescription>
      </Alert>,
    ),
  ).toContain('role="status"');
  expect(
    web.renderToHtml(
      <Alert priority="assertive">
        <AlertDescription>Needs immediate attention</AlertDescription>
      </Alert>,
    ),
  ).toContain('role="alert"');
  expect(web.renderToHtml(<Skeleton />)).toContain('aria-hidden="true"');
  const spinner = web.renderToHtml(<Spinner label="Reading" />);
  expect(spinner).toContain('role="status"');
  expect(spinner).toContain("Reading");
  expect(spinner).not.toContain("progressbar");
});

test("breadcrumb destinations keep their native link and current is explicit", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Breadcrumb aria-label="Location">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink render={(props) => <a {...props} href="/one" />}>One</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbLink current render={(props) => <a {...props} href="/two" />}>
            Two
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbLink render={(props) => <a {...props} href="/three" />}>Three</BreadcrumbLink>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>,
  );
  expect(html).toMatch(/<a(?=[^>]*href="\/two")(?=[^>]*aria-current="page")[^>]*>Two<\/a>/);
  expect(html).toMatch(/<a(?=[^>]*href="\/three")(?![^>]*aria-current)[^>]*>Three<\/a>/);
  expect((html.match(/aria-hidden="true"/g) ?? []).length).toBe(2);
});
