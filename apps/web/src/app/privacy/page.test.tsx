import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PrivacyPage from "./page";

describe("privacy page", () => { it("explains data controls and links back", () => { render(<PrivacyPage />); expect(screen.getByRole("heading", { name: /política de privacidade/i })).toBeInTheDocument(); expect(screen.getByRole("link", { name: /saaS lead/i })).toHaveAttribute("href", "/site"); }); });
