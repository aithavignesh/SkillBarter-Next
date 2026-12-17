import { describe, expect, it } from "vitest";
import {
  contactEnquirySubmitSchema,
  hasCmsPermission,
  isCmsAdminRole,
  safeUrlOrPathSchema,
  slugSchema,
} from "@skillbarter/shared";
import { sanitizeDisplayHtml } from "../src/lib/cmsServer";

describe("CMS Shared RBAC, Validation & Display Sanitizer", () => {
  it("enforces role permissions accurately across all CMS and platform roles", () => {
    expect(isCmsAdminRole("user")).toBe(false);
    expect(isCmsAdminRole("content_admin")).toBe(true);
    expect(isCmsAdminRole("publisher")).toBe(true);
    expect(isCmsAdminRole("hr_admin")).toBe(true);
    expect(isCmsAdminRole("support_admin")).toBe(true);
    expect(isCmsAdminRole("admin")).toBe(true);
    expect(isCmsAdminRole("owner")).toBe(true);

    expect(hasCmsPermission("content_admin", "cms:content:edit")).toBe(true);
    expect(hasCmsPermission("content_admin", "cms:content:publish")).toBe(false);
    expect(hasCmsPermission("content_admin", "cms:careers:manage")).toBe(false);

    expect(hasCmsPermission("publisher", "cms:content:publish")).toBe(true);
    expect(hasCmsPermission("publisher", "cms:content:edit")).toBe(false);

    expect(hasCmsPermission("hr_admin", "cms:careers:manage")).toBe(true);
    expect(hasCmsPermission("hr_admin", "cms:enquiries:manage")).toBe(false);

    expect(hasCmsPermission("support_admin", "cms:enquiries:manage")).toBe(true);
    expect(hasCmsPermission("support_admin", "cms:careers:manage")).toBe(false);
  });

  it("validates URL slugs and blocks unsafe URL schemes", () => {
    expect(slugSchema.safeParse("about-us").success).toBe(true);
    expect(slugSchema.safeParse("Invalid Slug!").success).toBe(false);

    expect(safeUrlOrPathSchema.safeParse("/about").success).toBe(true);
    expect(safeUrlOrPathSchema.safeParse("https://example.com/logo.png").success).toBe(true);
    expect(safeUrlOrPathSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeUrlOrPathSchema.safeParse("//evil.example/redirect").success).toBe(false);
  });

  it("sanitizes unsafe scripts and inline event handlers before display", () => {
    const clean = sanitizeDisplayHtml('<p onclick="alert(1)">Hello</p><script>evil()</script>');
    expect(clean).toContain("Hello");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onclick");
  });

  it("validates contact enquiry input strictly", () => {
    const ok = contactEnquirySubmitSchema.safeParse({
      name: "Asha",
      email: "asha@example.com",
      subject: "Campus Partnership",
      category: "partnerships",
      message: "Interested in collaborating with SkillBarter on our engineering campus.",
    });
    expect(ok.success).toBe(true);

    const bad = contactEnquirySubmitSchema.safeParse({
      name: "A",
      email: "bad-email",
      subject: "Hi",
      category: "general",
      message: "Too short",
    });
    expect(bad.success).toBe(false);
  });
});
