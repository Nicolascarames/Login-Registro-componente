import { describe, expect, it } from "vitest";
import { generateAuthSql } from "./generateAuthSql";

describe("generateAuthSql", () => {
  it("generates public-schema SQL without a schema-create statement", () => {
    const sql = generateAuthSql({ schema: "public", roles: ["user", "mid", "admin"], bucket: "acme-avatars" });
    expect(sql).not.toContain("create schema if not exists public;");
    expect(sql).toContain("create type public.app_role as enum ('user', 'mid', 'admin');");
    expect(sql).toContain("role public.app_role not null default 'user'");
    expect(sql).toContain("role = 'admin'");
    expect(sql).toContain("'acme-avatars'");
    expect(sql).toContain("public.is_admin()");
  });

  it("generates a schema-create statement for a custom schema", () => {
    const sql = generateAuthSql({ schema: "acme", roles: ["user", "admin"], bucket: "acme-avatars" });
    expect(sql).toContain("create schema if not exists acme;");
    expect(sql).toContain("create type acme.app_role as enum ('user', 'admin');");
    expect(sql).toContain("acme.is_admin()");
  });

  it("throws with fewer than 2 roles", () => {
    expect(() => generateAuthSql({ schema: "public", roles: ["admin"], bucket: "x-avatars" })).toThrow(
      /at least 2 entries/
    );
  });

  it("throws with an invalid schema name", () => {
    expect(() =>
      generateAuthSql({ schema: "Acme-1", roles: ["user", "admin"], bucket: "x-avatars" })
    ).toThrow(/Invalid schema name/);
  });

  it("throws with duplicate role names", () => {
    expect(() =>
      generateAuthSql({ schema: "public", roles: ["user", "user", "admin"], bucket: "x-avatars" })
    ).toThrow(/Duplicate role name/);
  });
});
