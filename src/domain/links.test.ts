import { describe, expect, it } from "vitest";
import { splitLinks } from "./links";

describe("splitLinks", () => {
  it("keeps the full stop after a link out of the link", () => {
    expect(splitLinks("Ambil nomor di https://x.app/antre.")).toEqual([
      { text: "Ambil nomor di " },
      { text: "x.app/antre", href: "https://x.app/antre" },
      { text: "." },
    ]);
  });
  it("drops commas, question marks and quotes after a link too", () => {
    const hrefs = (t: string) => splitLinks(t).flatMap((p) => (p.href ? [p.href] : []));
    expect(hrefs("Cek https://x.app/barber, lalu https://x.app/kartu?")).toEqual([
      "https://x.app/barber",
      "https://x.app/kartu",
    ]);
    expect(hrefs('Buka "https://x.app/harga".')).toEqual(["https://x.app/harga"]);
  });
  it("keeps a query string and a link inside brackets whole", () => {
    expect(splitLinks("(https://x.app/antre?cabang=pulau-kalimantan)")).toEqual([
      { text: "(" },
      { text: "x.app/antre?cabang=pulau-kalimantan", href: "https://x.app/antre?cabang=pulau-kalimantan" },
      { text: ")" },
    ]);
  });
  it("leaves text without links alone", () => {
    expect(splitLinks("Halo, ada yang bisa dibantu?")).toEqual([{ text: "Halo, ada yang bisa dibantu?" }]);
  });
});
