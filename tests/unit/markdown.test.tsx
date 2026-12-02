import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "@/components/ui/Markdown";

describe("Markdown seguro del contenido editable", () => {
  it("convierte títulos, listas, negritas y enlaces", () => {
    const html = renderToStaticMarkup(<Markdown texto={"## Envíos\n\n- uno\n- **dos**\n\nVer [contacto](/contacto)"} />);
    expect(html).toContain("<h2>Envíos</h2>");
    expect(html).toContain("<li><strong>dos</strong></li>");
    expect(html).toContain('href="/contacto"');
  });
  it("nunca inserta HTML: un <script> se muestra como texto", () => {
    const html = renderToStaticMarkup(<Markdown texto={'<script>alert(1)</script> <img src=x onerror=alert(1)>'} />);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });
  it("descarta enlaces javascript: y protocolos no seguros", () => {
    const html = renderToStaticMarkup(<Markdown texto={"[clic](javascript:alert(1)) [web](http://inseguro.com) [ok](https://seguro.com)"} />);
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("http://inseguro.com");
    expect(html).toContain('href="https://seguro.com"');
  });
});
