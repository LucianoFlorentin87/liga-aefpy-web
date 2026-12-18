"use client";
import { useState } from "react";
type Row = (string | number)[];
const clean = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function useDirectory() {
  const [query, search] = useState(""),
    [status, change] = useState(""),
    [position, filter] = useState("");
  return {
    query,
    search,
    status,
    change,
    position,
    filter,
    accept: (name: string, state: string, pos = "") =>
      (!status || status === state) &&
      (!position || position === pos) &&
      clean(name).includes(clean(query.trim())),
  };
}
export function Directory({
  report = false,
  tools,
  title,
  rows,
  headers,
}: {
  tools: ReturnType<typeof useDirectory>;
  report?: boolean;
  title: string;
  rows: Row[];
  headers: string[];
}) {
  const [busy, set] = useState(""),
    [error, warn] = useState(false);
  async function download(kind: string) {
    set(kind);
    warn(false);
    try {
      let bytes: Uint8Array;
      const crest = await (await fetch("/logo-liga-aefpy.png")).arrayBuffer();
      if (kind === "xlsx") {
        const { Workbook } = await import("exceljs");
        const book = new Workbook(),
          sheet = book.addWorksheet(title);
        sheet.addRows([headers, ...rows]);
        sheet.columns.forEach((c) => {
          c.width = 27;
        });
        sheet.spliceRows(1, 0, ["", "Liga AEFPY / " + title]);
        sheet.getRow(1).height = 42;
        sheet.addImage(book.addImage({ buffer: crest, extension: "png" }), {
          tl: { col: 0.2, row: 0.02 },
          ext: { width: 43, height: 51 },
        });
        sheet.getRow(1).font = {
          bold: true,
          size: 17,
          color: { argb: "FF000099" },
        };
        sheet.getRow(2).font = { bold: true, color: { argb: "FFFFFFFF" } };
        sheet.getRow(2).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF000099" },
        };
        sheet.views = [{ state: "frozen", ySplit: 2 }];
        bytes = new Uint8Array(await book.xlsx.writeBuffer());
      } else {
        const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
        const doc = await PDFDocument.create(),
          font = await doc.embedFont(StandardFonts.Helvetica);
        const mark = await doc.embedPng(crest);
        const width = 788 / headers.length;
        for (let i = 0; i < rows.length; i += 22) {
          const p = doc.addPage([842, 595]);
          p.drawRectangle({
            x: 0,
            y: 537,
            width: 842,
            height: 58,
            color: rgb(0, 0, 0.58),
          });
          p.drawImage(mark, { x: 26, y: 542, width: 36, height: 46 });
          p.drawText("Liga AEFPY / " + title + "   ·   " + (1 + i / 22), {
            x: 74,
            y: 552,
            size: 18,
            color: rgb(1, 1, 0),
          });
          [headers, ...rows.slice(i, i + 22)].forEach((row, j) =>
            row.forEach((value, k) => {
              const t = String(value).replace(/[^\x20-\xff]/g, " ");
              let line = "";
              for (const ch of t) {
                if (font.widthOfTextAtSize(line + ch, 9) > width - 7) {
                  line = line.slice(0, -3) + "...";
                  break;
                }
                line += ch;
              }
              p.drawText(line, {
                x: 26 + k * width,
                y: 520 - j * 22,
                size: 9,
                font,
              });
            }),
          );
        }
        bytes = await doc.save();
      }
      const a = document.createElement("a");
      a.download = title + "." + kind;
      a.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)]));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      warn(true);
    } finally {
      set("");
    }
  }
  return (
    <div className="panel-tools">
      <input
        type="search"
        aria-label={"Buscar en " + title}
        placeholder={"Buscar en " + title.toLowerCase() + "…"}
        value={tools.query}
        onChange={(e) => tools.search(e.target.value)}
      />
      <select
        hidden={report}
        aria-label="Estado"
        value={tools.status}
        onChange={(e) => tools.change(e.target.value)}
      >
        <option value="">Todos los estados</option>
        <option value="ACTIVO">Activos</option>
        <option value="INACTIVO">Inactivos</option>
        {title === "Equipos" && <option value="RETIRADO">Retirados</option>}
      </select>
      {title !== "Equipos" && (
        <select
          aria-label="Posición"
          value={tools.position}
          onChange={(e) => tools.filter(e.target.value)}
        >
          <option value="">Toda posición</option>
          {["ARQUERO", "DEFENSOR", "MEDIOCAMPISTA", "DELANTERO"].map((v) => (
            <option key={v} value={v}>
              {v[0] + v.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      )}
      <strong aria-live="polite">{rows.length} en lista</strong>
      {["xlsx", "pdf"].map((k) => (
        <button
          type="button"
          key={k}
          disabled={!!busy || !rows.length}
          onClick={() => download(k)}
        >
          {busy === k ? "Generando…" : k === "xlsx" ? "↓ Excel" : "↓ PDF"}
        </button>
      ))}
      {error && <span role="alert">No se pudo generar el archivo.</span>}
    </div>
  );
}
