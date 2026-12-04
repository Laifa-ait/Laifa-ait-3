import React from "react";
import {
  SizeGuideStandard,
  SizeGuideCategory,
  EUROPE_WOMEN_ROWS,
  EUROPE_MEN_ROWS,
  EUROPE_SHOES_ROWS,
  CHINA_WOMEN_ROWS,
  CHINA_MEN_ROWS,
  CHINA_SHOES_ROWS,
} from "./sizeGuideData";

interface SizeGuideTableProps {
  standard: SizeGuideStandard;
  category: SizeGuideCategory;
  selectedRow: number | null;
  onSelectRow: (idx: number | null) => void;
}

export const SizeGuideTable: React.FC<SizeGuideTableProps> = ({
  standard,
  category,
  selectedRow,
  onSelectRow,
}) => {
  const toggleRow = (idx: number) => onSelectRow(selectedRow === idx ? null : idx);
  const rowClass = (idx: number) =>
    `cursor-pointer transition-colors ${
      selectedRow === idx ? "bg-[#FFF1F2]/80" : "hover:bg-[#FAF8F5]"
    }`;

  const europeClothingRows = category === "men" ? EUROPE_MEN_ROWS : EUROPE_WOMEN_ROWS;
  const chinaClothingRows = category === "men" ? CHINA_MEN_ROWS : CHINA_WOMEN_ROWS;

  return (
    <div className="rounded-2xl border border-[#E7E3DC] bg-white overflow-hidden shadow-[0_2px_12px_rgba(20,20,20,0.03)]">
      {standard === "europe" && category !== "shoes" && (
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="bg-[#FAF8F5] border-b border-[#E7E3DC] text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#63605B]">
              <th className="py-2.5 px-2.5 sm:px-4">Taille</th>
              <th className="py-2.5 px-2 sm:px-3">EU / FR</th>
              <th className="py-2.5 px-2 sm:px-3">UK / US</th>
              <th className="py-2.5 px-2 sm:px-3 text-end">Poitrine (cm)</th>
              <th className="py-2.5 px-2.5 sm:px-4 text-end">Taille (cm)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EDE7] text-xs tabular-nums">
            {europeClothingRows.map((row, idx) => (
              <tr key={row.intl} onClick={() => toggleRow(idx)} className={rowClass(idx)}>
                <td className="py-2.5 px-2.5 sm:px-4 font-extrabold text-[#141414]">
                  {row.intl}
                </td>
                <td className="py-2.5 px-2 sm:px-3 font-bold text-[#9F1239]">
                  {row.euFr}
                </td>
                <td className="py-2.5 px-2 sm:px-3 text-[#63605B]">{row.ukUs}</td>
                <td className="py-2.5 px-2 sm:px-3 text-end text-[#141414] font-medium">
                  {row.chestCm}
                </td>
                <td className="py-2.5 px-2.5 sm:px-4 text-end text-[#63605B]">
                  {row.waistCm}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {standard === "europe" && category === "shoes" && (
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="bg-[#FAF8F5] border-b border-[#E7E3DC] text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#63605B]">
              <th className="py-2.5 px-3 sm:px-4">EU / FR</th>
              <th className="py-2.5 px-2.5 sm:px-3">UK</th>
              <th className="py-2.5 px-2.5 sm:px-3">US</th>
              <th className="py-2.5 px-3 sm:px-4 text-end">Longueur pied (cm)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EDE7] text-xs tabular-nums">
            {EUROPE_SHOES_ROWS.map((row, idx) => (
              <tr key={row.eu} onClick={() => toggleRow(idx)} className={rowClass(idx)}>
                <td className="py-2.5 px-3 sm:px-4 font-extrabold text-[#141414]">
                  {row.eu}
                </td>
                <td className="py-2.5 px-2.5 sm:px-3 text-[#63605B] font-medium">
                  {row.uk}
                </td>
                <td className="py-2.5 px-2.5 sm:px-3 text-[#63605B] font-medium">
                  {row.us}
                </td>
                <td className="py-2.5 px-3 sm:px-4 text-end font-bold text-[#9F1239]">
                  {row.footCm} cm
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {standard === "china" && category !== "shoes" && (
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="bg-[#FAF8F5] border-b border-[#E7E3DC] text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#63605B]">
              <th className="py-2.5 px-2.5 sm:px-4">EU / TR</th>
              <th className="py-2.5 px-2 sm:px-3">Norme CN (GB/T)</th>
              <th className="py-2.5 px-2 sm:px-3 text-end">Poitrine</th>
              <th className="py-2.5 px-2.5 sm:px-4 text-end">Conseil</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EDE7] text-xs tabular-nums">
            {chinaClothingRows.map((row, idx) => (
              <tr key={row.euTr} onClick={() => toggleRow(idx)} className={rowClass(idx)}>
                <td className="py-2.5 px-2.5 sm:px-4 font-extrabold text-[#141414] whitespace-nowrap">
                  {row.euTr}
                </td>
                <td className="py-2.5 px-2 sm:px-3">
                  <span className="font-bold text-[#141414]">{row.cnLabel}</span>
                  <span className="block text-[10px] text-[#63605B] font-mono">
                    {row.gbCode}
                  </span>
                </td>
                <td className="py-2.5 px-2 sm:px-3 text-end text-[#63605B] whitespace-nowrap">
                  {row.chestCm} cm
                </td>
                <td className="py-2.5 px-2.5 sm:px-4 text-end font-bold text-[#9F1239] whitespace-nowrap">
                  {row.advice}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {standard === "china" && category === "shoes" && (
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="bg-[#FAF8F5] border-b border-[#E7E3DC] text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#63605B]">
              <th className="py-2.5 px-2.5 sm:px-4">EU</th>
              <th className="py-2.5 px-2 sm:px-3">CN (mm)</th>
              <th className="py-2.5 px-2 sm:px-3 text-end">Pied (cm)</th>
              <th className="py-2.5 px-2.5 sm:px-4 text-end">Conseil CN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EDE7] text-xs tabular-nums">
            {CHINA_SHOES_ROWS.map((row, idx) => (
              <tr key={row.eu} onClick={() => toggleRow(idx)} className={rowClass(idx)}>
                <td className="py-2.5 px-2.5 sm:px-4 font-extrabold text-[#141414]">
                  {row.eu}
                </td>
                <td className="py-2.5 px-2 sm:px-3">
                  <span className="font-bold text-[#141414]">{row.cnSize}</span>
                  <span className="block text-[10px] text-[#63605B] font-mono">
                    {row.mondoMm}
                  </span>
                </td>
                <td className="py-2.5 px-2 sm:px-3 text-end text-[#63605B] whitespace-nowrap">
                  {row.footCm}
                </td>
                <td className="py-2.5 px-2.5 sm:px-4 text-end font-bold text-[#9F1239] whitespace-nowrap">
                  {row.advice}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
