import { describe, it, expect } from "vitest";
import {
   isEmail,
   isPhone,
   isName,
   isPassport,
   passportKey,
   slugify,
   fileError,
} from "../../lib/validate";

describe("V2 validation helpers", () => {
   it("validates and normalizes passport numbers", () => {
      expect(isPassport("Z1234567")).toBe(true);
      expect(isPassport("a-998877")).toBe(true);
      expect(passportKey(" z-123 456 ")).toBe("Z123456");
      expect(isPassport("123")).toBe(false);
      expect(isPassport("")).toBe(false);
   });

   it("validates emails, phones, names, and slugs", () => {
      expect(isEmail("rajesh@axxonhr.com")).toBe(true);
      expect(isEmail("bad-email")).toBe(false);
      expect(isPhone("+91 9876543210")).toBe(true);
      expect(isPhone("123")).toBe(false);
      expect(isName("Mathew PC")).toBe(true);
      expect(isName("1234")).toBe(false);
      expect(slugify("Axxon HR Solutions (Internal)")).toBe(
         "axxon-hr-solutions-internal",
      );
   });

   it("validates upload file size and mime types", () => {
      expect(fileError(null)).toContain("Choose a file");
      expect(
         fileError({ size: 11 * 1024 * 1024, type: "application/pdf" }),
      ).toContain("10 MB");
      expect(fileError({ size: 1000, type: "application/zip" })).toContain(
         "Only PDF",
      );
      expect(fileError({ size: 1000, type: "application/pdf" })).toBe("");
   });
});
