import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import JarvisPage from "./page.js";
describe("Jarvis dashboard", () => { it("renders operational modules", () => { const html = renderToStaticMarkup(<JarvisPage />); expect(html).toContain("JARVIS"); expect(html).toContain("Tarefas prioritárias"); expect(html).toContain("Agenda operacional"); expect(html).toContain("Confirmações"); expect(html).toContain("Auditoria"); expect(html).toContain("Modo seguro"); }); });
