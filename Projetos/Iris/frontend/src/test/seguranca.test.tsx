import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LinkExterno, urlSegura } from "../components/common/LinkExterno";

describe("links externos (B3, B4)", () => {
  it("só aceita http e https", () => {
    expect(urlSegura("https://exemplo.org/a?b=1")).toBe("https://exemplo.org/a?b=1");
    expect(urlSegura("http://exemplo.org")).toBe("http://exemplo.org/");
    expect(urlSegura("javascript:alert(1)")).toBeNull();
    expect(urlSegura("data:text/html,oi")).toBeNull();
    expect(urlSegura("  JAVASCRIPT:alert(1)")).toBeNull();
    expect(urlSegura("/relativo")).toBeNull();
    expect(urlSegura("")).toBeNull();
    expect(urlSegura(undefined)).toBeNull();
  });

  it("abre em nova aba avisando, com noopener noreferrer", () => {
    render(<LinkExterno href="https://exemplo.org">Fonte</LinkExterno>);
    const a = screen.getByRole("link", { name: "Fonte (abre em nova aba)" });
    expect(a).toHaveAttribute("target", "_blank");
    expect(a).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("endereço inseguro vira texto, sem link", () => {
    render(<LinkExterno href="javascript:alert(1)">Fonte suspeita</LinkExterno>);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Fonte suspeita")).toBeInTheDocument();
  });
});
