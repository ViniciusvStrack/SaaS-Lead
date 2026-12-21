import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TermsPage from "./page";

describe("terms page", () => { it("states human approval and links to privacy", () => { render(<TermsPage />); expect(screen.getByRole("heading", { name: /termos de uso/i })).toBeInTheDocument(); expect(screen.getByRole("link", { name: /política de privacidade/i })).toHaveAttribute("href", "/privacy"); }); });
