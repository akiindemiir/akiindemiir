"""Rapor üretimi: PDF, DOCX (Word), HTML, CSV ve JSON."""

from __future__ import annotations

import csv
import datetime as _dt
import html
import json
import os
import re

_XML_BAD = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]")


def clean(s) -> str:
    if s is None:
        return ""
    return _XML_BAD.sub("�", str(s))


def fmt_dt(dt: _dt.datetime | None, tz: _dt.timezone) -> str:
    if not dt:
        return "—"
    return dt.astimezone(tz).strftime("%d.%m.%Y %H:%M:%S")


def tz_label(tz) -> str:
    key = getattr(tz, "key", None)
    if key:
        return key
    off = tz.utcoffset(None)
    total = int(off.total_seconds() // 60)
    sign = "+" if total >= 0 else "-"
    total = abs(total)
    return f"UTC{sign}{total // 60:02d}:{total % 60:02d}"


def fmt_utc(dt: _dt.datetime | None) -> str:
    return dt.astimezone(_dt.timezone.utc).strftime("%Y-%m-%d %H:%M:%S") if dt else "—"


def raw_time(v) -> str:
    if v is None:
        return "—"
    try:
        f = float(v)
    except (TypeError, ValueError):
        return str(v)
    return f"{f:.3f}".rstrip("0").rstrip(".")


_LOG_HIDE = ("zaman_utc", "islem", "sira", "onceki_hash", "kayit_hash")


def log_line(e: dict) -> str:
    extra = ", ".join(f"{k}: {v}" for k, v in e.items() if k not in _LOG_HIDE)
    h = f" · h:{str(e.get('kayit_hash', ''))[:12]}" if e.get("kayit_hash") else ""
    return f"{e.get('sira', '')}. {e['zaman_utc']} — {e['islem']}" + (f" ({extra})" if extra else "") + h


EV_LABELS = {"delil_no": "Delil no", "yedek_dosya_kimligi": "Yedek dosya kimliği (SHA-1 ad)", "alan": "Alan (domain)",
             "goreli_yol": "Göreli yol", "LastModified": "Cihazda son değişiklik", "Birth": "Cihazda oluşturulma",
             "kaynak_yol": "Kaynak yol", "yedekteki_ham_dosya_sha256": "Yedekteki ham dosya SHA-256",
             "dogrulama": "Son bütünlük doğrulaması"}


def evidence_rows(ev: dict) -> dict:
    d = {"Delil no": ev.get("delil_no", ""), "Dosya": ev["ad"], "Rol": ev["rol"],
         "Boyut": f"{ev['boyut']:,} bayt".replace(",", "."), "MD5": ev["md5"], "SHA-1": ev["sha1"],
         "SHA-256": ev["sha256"]}
    for k in ("yedek_dosya_kimligi", "alan", "goreli_yol", "yedekteki_ham_dosya_sha256", "kaynak_yol",
              "LastModified", "Birth", "dogrulama"):
        if ev.get(k):
            d[EV_LABELS[k]] = ev[k]
    return d


def tool_rows(tool: dict) -> dict:
    d = {"Araç": f"{tool['arac']} v{tool['surum']}", "Kaynak kodu SHA-256 (toplu)": tool["kaynak_kodu_sha256"]}
    d.update({f"Kütüphane: {k}": v for k, v in tool["kutuphaneler"].items()})
    d.update({f"Dosya: {k}": v for k, v in tool["kaynak_dosyalari"].items()})
    return d


# --------------------------------------------------------------------------- #
# PDF
# --------------------------------------------------------------------------- #

FONT_CANDIDATES = [
    ("C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/arialbd.ttf"),
    ("C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/segoeuib.ttf"),
    ("/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
    ("/Library/Fonts/Arial.ttf", "/Library/Fonts/Arial Bold.ttf"),
    ("/Library/Fonts/Arial Unicode.ttf", None),
    ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ("/usr/share/fonts/TTF/DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf"),
    ("/usr/share/fonts/dejavu/DejaVuSans.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"),
    ("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
     "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"),
    ("/usr/share/fonts/noto/NotoSans-Regular.ttf", "/usr/share/fonts/noto/NotoSans-Bold.ttf"),
]


def _register_fonts(custom: str | None):
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont

    cands = [(custom, None)] if custom else []
    cands += FONT_CANDIDATES
    for reg, bold in cands:
        if reg and os.path.exists(reg):
            try:
                pdfmetrics.registerFont(TTFont("RptReg", reg))
                if bold and os.path.exists(bold):
                    pdfmetrics.registerFont(TTFont("RptBold", bold))
                else:
                    pdfmetrics.registerFont(TTFont("RptBold", reg))
                face = pdfmetrics.getFont("RptReg").face
                return "RptReg", "RptBold", set(face.charToGlyph.keys()), reg
            except Exception:
                continue
    # reportlab ile gelen Vera yazı tipi (Türkçe ğ/ş/ı için yetersiz olabilir)
    import reportlab
    vera = os.path.join(os.path.dirname(reportlab.__file__), "fonts", "Vera.ttf")
    verab = os.path.join(os.path.dirname(reportlab.__file__), "fonts", "VeraBd.ttf")
    pdfmetrics.registerFont(TTFont("RptReg", vera))
    pdfmetrics.registerFont(TTFont("RptBold", verab if os.path.exists(verab) else vera))
    return "RptReg", "RptBold", set(pdfmetrics.getFont("RptReg").face.charToGlyph.keys()), vera


def _pdf_text(s, glyphs: set) -> str:
    s = clean(s)
    out = []
    for ch in s:
        cp = ord(ch)
        if ch == "\n":
            out.append("<br/>")
        elif cp in glyphs or ch in " \t":
            out.append(html.escape(ch, quote=False))
        elif cp in (0x200D, 0xFE0F, 0xFE0E) or 0x1F3FB <= cp <= 0x1F3FF:
            continue  # birleştirici / ten rengi seçiciler
        else:
            out.append(f"[U+{cp:04X}]")
    return "".join(out)


def write_pdf(case: dict, path: str, tz, font: str | None = None) -> str:
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_CENTER
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import (KeepTogether, LongTable, PageBreak, Paragraph, SimpleDocTemplate, Spacer,
                                    Table, TableStyle)

    reg, bold, glyphs, font_path = _register_fonts(font)
    T = lambda s: _pdf_text(s, glyphs)  # noqa: E731

    base = ParagraphStyle("b", fontName=reg, fontSize=8.5, leading=11)
    small = ParagraphStyle("s", parent=base, fontSize=7, leading=9)
    mono = ParagraphStyle("m", parent=base, fontSize=6.5, leading=8.5)
    h1 = ParagraphStyle("h1", parent=base, fontName=bold, fontSize=17, leading=22, alignment=TA_CENTER,
                        spaceAfter=4)
    h2 = ParagraphStyle("h2", parent=base, fontName=bold, fontSize=12, leading=15, spaceBefore=10, spaceAfter=5,
                        textColor=colors.HexColor("#0B3D2E"))
    sub = ParagraphStyle("sub", parent=base, fontSize=9, alignment=TA_CENTER, textColor=colors.HexColor("#444444"))
    hdr = ParagraphStyle("hdr", parent=small, fontName=bold, textColor=colors.white)
    green, line = colors.HexColor("#0B3D2E"), colors.HexColor("#B8C4BF")

    grid = TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, line),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EEF3F1")),
        ("LEFTPADDING", (0, 0), (-1, -1), 4), ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ])

    def kv_table(d: dict, w1=48 * mm, w2=132 * mm, style=small):
        rows = [[Paragraph(T(k), small), Paragraph(T(v), style)] for k, v in d.items() if v not in (None, "")]
        if not rows:
            return Spacer(1, 1)
        t = Table(rows, colWidths=[w1, w2])
        t.setStyle(grid)
        return t

    def heading(text, level=0, style=h2):
        p = Paragraph(T(text), style)
        p._outline_level = level
        return p

    def table(head, rows, widths):
        data = [[Paragraph(T(x), hdr) for x in head]] + [[Paragraph(T(c), small) for c in r] for r in rows]
        t = LongTable(data, colWidths=widths, repeatRows=1)
        t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.3, line), ("BACKGROUND", (0, 0), (-1, 0), green),
                               ("VALIGN", (0, 0), (-1, -1), "TOP")]))
        return t

    story = []
    meta = case["meta"]
    story.append(Spacer(1, 18 * mm))
    story.append(Paragraph(T("WhatsApp (iOS) Adli İnceleme Raporu"), h1))
    story.append(Paragraph(T(f"{meta['arac']} v{meta['surum']} · Rapor tarihi: {meta['rapor_tarihi']}"), sub))
    story.append(Spacer(1, 8 * mm))

    sec = iter(range(1, 40))
    story.append(heading(f"{next(sec)}. Dosya ve inceleme bilgileri"))
    story.append(kv_table(case["case_info"]))
    if case.get("device"):
        story.append(heading(f"{next(sec)}. Cihaz / yedek bilgileri"))
        story.append(kv_table(case["device"]))

    story.append(heading(f"{next(sec)}. Delil dosyaları ve bütünlük (hash) değerleri"))
    for ev in case["evidence"]:
        story.append(KeepTogether([kv_table(evidence_rows(ev)), Spacer(1, 3 * mm)]))

    story.append(heading(f"{next(sec)}. Özet bulgular"))
    story.append(kv_table(case["summary"]))

    if case.get("keyword_terms"):
        story.append(heading(f"{next(sec)}. Anahtar kelime isabetleri"))
        story.append(Paragraph(T("Arama büyük/küçük harf ve Türkçe i/ı/İ/I farkına duyarsızdır. '#' sütunu, ilgili "
                                 "sohbet dökümündeki mesaj sıra numarasıdır."), small))
        rows = [[h["terim"], f"{h['sohbet_no']}. {h['sohbet']}", str(h["mesaj_no"]), fmt_dt(h["date"], tz),
                 h["gonderen"], h["baglam"], h["durum"]] for h in case["keyword_hits"]]
        if rows:
            story.append(table(("Terim", "Sohbet", "#", "Tarih", "Gönderen", "Bağlam", "Durum"), rows,
                               [17 * mm, 30 * mm, 9 * mm, 22 * mm, 25 * mm, 54 * mm, 23 * mm]))
        else:
            story.append(Paragraph(T("İsabet bulunamadı."), small))

    story.append(heading(f"{next(sec)}. Yöntem"))
    for item in case["method"]:
        story.append(Paragraph(T("• " + item), small))
    if case.get("limitations"):
        story.append(heading(f"{next(sec)}. Sınırlamalar"))
        for item in case["limitations"]:
            story.append(Paragraph(T("• " + item), small))
    if case.get("parameters"):
        story.append(heading(f"{next(sec)}. İnceleme parametreleri"))
        story.append(kv_table(case["parameters"]))
    if case.get("tool"):
        story.append(heading(f"{next(sec)}. Araç ve ortam (tekrarlanabilirlik)"))
        story.append(kv_table(tool_rows(case["tool"]), style=mono))

    if case.get("chat_index"):
        story.append(heading(f"{next(sec)}. Sohbet listesi"))
        rows = [[str(i), c["name"], c["type"], str(len(c["messages"])), str(c["recovered_count"]),
                 fmt_dt(c["last_date"], tz)] for i, c in enumerate(case["chats"], 1)]
        story.append(table(("#", "Sohbet", "Tür", "Mesaj", "Kurtarılan", "Son mesaj"), rows,
                           [8 * mm, 74 * mm, 20 * mm, 18 * mm, 22 * mm, 38 * mm]))

    widths = [9 * mm, 25 * mm, 33 * mm, 78 * mm, 35 * mm]
    pad = [("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 3),
           ("RIGHTPADDING", (0, 0), (-1, -1), 3), ("TOPPADDING", (0, 0), (-1, -1), 2),
           ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]
    st_plain = TableStyle(pad + [("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#C9D3CF"))])
    st_me = TableStyle(pad + [("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#C9D3CF")),
                              ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#EAF6EE"))])
    st_rec = TableStyle(pad + [("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#C9D3CF")),
                               ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FDE2E2"))])
    chats_sec = next(sec)
    for idx, c in enumerate(case["chats"], 1):
        story.append(PageBreak())
        if idx == 1:
            story.append(heading(f"{chats_sec}. Sohbet dökümleri"))
        story.append(heading(f"Sohbet {idx}: {c['name']}", level=1))
        story.append(Paragraph(T(f"Tür: {c['type']} · Kimlik (JID): {c['jid'] or '—'} · Mesaj: "
                                 f"{len(c['messages'])} · Kurtarılan: {c['recovered_count']} · "
                                 f"Saatler: {tz_label(tz)} (UTC ve ham değer son sütunda)"), small))
        story.append(Spacer(1, 2 * mm))
        # Her mesaj tek satırlık bir tablo: reportlab'ın uzun tabloları sayfalara bölerken yaşadığı
        # karesel yavaşlamayı önler (yüz binlerce mesajda doğrusal süre).
        ht = Table([[Paragraph(T(x), hdr) for x in ("#", "Tarih / saat", "Gönderen", "İçerik", "Durum / kaynak")]],
                   colWidths=widths)
        ht.setStyle(TableStyle(pad + [("BACKGROUND", (0, 0), (-1, -1), green)]))
        story.append(ht)
        for j, m in enumerate(c["messages"], 1):
            when = f"UTC {fmt_utc(m['date'])}<br/>Ham: {T(raw_time(m.get('raw_date')))}"
            if m["recovered"]:
                note = f"<b>{T(m['recovery_label'])}</b><br/>{T(m['recovery_source'])}"
                if m["truncated"]:
                    note += "<br/>(kısmi/kesik kayıt)"
                note += f"<br/>Kayıt SHA-256: {T(m['recovery_hash'][:16])}…<br/>{when}"
            else:
                flags = ["Yıldızlı"] if m["starred"] else []
                if m["pk"] is not None:
                    flags.append(f"ZWAMESSAGE Z_PK {m['pk']}")
                note = T(" · ".join(flags)) + ("<br/>" if flags else "") + when
            content = clean(m["content"])
            # Bir sayfadan uzun mesajlar devam satırlarına bölünür (içerik kısaltılmaz).
            pieces = [content[i:i + 1800] for i in range(0, len(content), 1800)] or [""]
            style = st_rec if m["recovered"] else (st_me if m["from_me"] else st_plain)
            for k, piece in enumerate(pieces):
                first = k == 0
                row = [Paragraph(str(j) if first else "", small),
                       Paragraph(T(fmt_dt(m["date"], tz)) if first else "(devam)", small),
                       Paragraph(T(m["sender"]) if first else "", small),
                       Paragraph(T(piece), base),
                       Paragraph(note if first else "", mono)]
                t = Table([row], colWidths=widths)
                t.setStyle(style)
                story.append(t)

    story.append(PageBreak())
    story.append(heading(f"{next(sec)}. Ek: İşlem (delil zinciri) kaydı"))
    chain = case.get("log_chain") or {}
    if chain:
        story.append(Paragraph(T(f"Kayıtlar hash zinciriyle bağlıdır (her kayıt bir öncekinin SHA-256 değerini "
                                 f"içerir). Rapor anındaki kayıt sayısı: {chain.get('kayit')}, son kayıt hash'i: "
                                 f"{chain.get('son_hash')}. Tam kayıt: islem_kaydi.jsonl"), small))
        story.append(Spacer(1, 2 * mm))
    for e in case["log"]:
        story.append(Paragraph(T(log_line(e)), mono))

    story.append(PageBreak())
    story.append(heading(f"{next(sec)}. Beyan ve imza"))
    story.append(Paragraph(T(case.get("attestation") or ""), base))
    story.append(Spacer(1, 10 * mm))
    sign = Table([[Paragraph(T("İnceleyen"), small), Paragraph(T(case["case_info"].get("İnceleyen uzman") or ""),
                                                                small)],
                  [Paragraph(T("Unvan / sicil"), small), ""], [Paragraph(T("Tarih"), small), ""],
                  [Paragraph(T("İmza"), small), ""]], colWidths=[40 * mm, 100 * mm], rowHeights=[9 * mm] * 4)
    sign.setStyle(grid)
    story.append(sign)
    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph(T(case["disclaimer"]), small))

    footer_txt = f"Dosya no: {case['case_info'].get('Dosya / soruşturma no') or '—'} · {meta['arac']} v{meta['surum']}"

    def on_page(canvas, doc):
        canvas.saveState()
        if doc.page == 1:
            canvas.showOutline()
        canvas.setFont(reg, 7)
        canvas.setFillColor(colors.HexColor("#555555"))
        canvas.drawString(15 * mm, 9 * mm, footer_txt)
        label = f"Sayfa {doc.page} / "
        x = A4[0] - 15 * mm - 12 * mm
        canvas.drawRightString(x, 9 * mm, label)
        canvas.translate(x + 0.6 * mm, 9 * mm)
        canvas.doForm("toplamSayfa")
        canvas.restoreState()

    class _Doc(SimpleDocTemplate):
        _outline_n = 0

        def afterFlowable(self, flowable):
            level = getattr(flowable, "_outline_level", None)
            if level is not None:
                key = f"bm{self._outline_n}"
                self._outline_n += 1
                self.canv.bookmarkPage(key)
                self.canv.addOutlineEntry(flowable.getPlainText()[:120], key, level=level, closed=level > 0)

        def _endBuild(self):
            self._doSave = 0
            super()._endBuild()
            c = self.canv
            c.beginForm("toplamSayfa")
            c.setFont(reg, 7)
            c.setFillColor(colors.HexColor("#555555"))
            c.drawString(0, 0, str(self.page))
            c.endForm()
            c.save()

    doc = _Doc(path, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=14 * mm,
               bottomMargin=16 * mm, title="WhatsApp iOS Adli İnceleme Raporu",
               author=case["case_info"].get("İnceleyen uzman") or "", creator=f"{meta['arac']} v{meta['surum']}",
               subject=f"Dosya no: {case['case_info'].get('Dosya / soruşturma no') or '—'}")
    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
    return font_path


# --------------------------------------------------------------------------- #
# DOCX
# --------------------------------------------------------------------------- #

def write_docx(case: dict, path: str, tz: _dt.timezone) -> None:
    from docx import Document
    from docx.enum.text import WD_COLOR_INDEX
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Mm, Pt, RGBColor

    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Mm(210), Mm(297)
    sec.left_margin = sec.right_margin = Mm(18)
    sec.top_margin = sec.bottom_margin = Mm(16)
    normal = doc.styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(9.5)

    fp = sec.footer.paragraphs[0]
    meta0 = case["meta"]
    fp.text = (f"Dosya no: {case['case_info'].get('Dosya / soruşturma no') or '—'} · {meta0['arac']} "
               f"v{meta0['surum']}    Sayfa ")

    def _field(instr):
        fld = OxmlElement("w:fldSimple")
        fld.set(qn("w:instr"), instr)
        r = OxmlElement("w:r")
        t = OxmlElement("w:t")
        t.text = "1"
        r.append(t)
        fld.append(r)
        fp._p.append(fld)

    _field("PAGE")
    fp.add_run(" / ")
    _field("NUMPAGES")

    def kv(d: dict):
        rows = [(k, v) for k, v in d.items() if v not in (None, "")]
        if not rows:
            return
        table = doc.add_table(rows=0, cols=2)
        table.style = "Table Grid"
        for k, v in rows:
            cells = table.add_row().cells
            cells[0].text = clean(k)
            cells[1].text = clean(v)
            for c in cells:
                for p in c.paragraphs:
                    for run in p.runs:
                        run.font.size = Pt(8)
            cells[0].paragraphs[0].runs[0].bold = True
        doc.add_paragraph()

    # python-docx'in add_paragraph() çağrısı her seferinde gövdeyi baştan tarar (O(n²)); yüz binlerce
    # mesaj için paragrafı doğrudan bölüm sonu işaretinin (sectPr) önüne ekliyoruz.
    from docx.text.paragraph import Paragraph as _Paragraph
    body_el = doc.element.body
    sect = body_el.sectPr  # bir kez bulunur; her eklemede yeniden aramak da doğrusal tarama demektir

    def fast_paragraph(text: str | None = None):
        p_el = OxmlElement("w:p")
        if sect is not None:
            sect.addprevious(p_el)
        else:
            body_el.append(p_el)
        par = _Paragraph(p_el, doc._body)
        if text:
            par.add_run(text)
        return par

    meta = case["meta"]
    doc.add_heading("WhatsApp (iOS) Adli İnceleme Raporu", 0)
    doc.add_paragraph(f"{meta['arac']} v{meta['surum']} · Rapor tarihi: {meta['rapor_tarihi']}")
    sec = iter(range(1, 20))
    doc.add_heading(f"{next(sec)}. Dosya ve inceleme bilgileri", 1)
    kv(case["case_info"])
    if case.get("device"):
        doc.add_heading(f"{next(sec)}. Cihaz / yedek bilgileri", 1)
        kv(case["device"])
    doc.add_heading(f"{next(sec)}. Delil dosyaları ve bütünlük (hash) değerleri", 1)
    for ev in case["evidence"]:
        kv(evidence_rows(ev))
    doc.add_heading(f"{next(sec)}. Özet bulgular", 1)
    kv(case["summary"])
    if case.get("keyword_terms"):
        doc.add_heading(f"{next(sec)}. Anahtar kelime isabetleri", 1)
        hits = case.get("keyword_hits") or []
        if not hits:
            doc.add_paragraph("İsabet bulunamadı.")
        else:
            tb = doc.add_table(rows=1, cols=6)
            tb.style = "Table Grid"
            for i, h in enumerate(("Terim", "Sohbet", "#", "Tarih", "Gönderen", "Bağlam / durum")):
                tb.rows[0].cells[i].text = h
            for h in hits:
                cells = tb.add_row().cells
                vals = (h["terim"], f"{h['sohbet_no']}. {h['sohbet']}", str(h["mesaj_no"]), fmt_dt(h["date"], tz),
                        h["gonderen"], f"{h['baglam']} ({h['durum']})")
                for i, v in enumerate(vals):
                    cells[i].text = clean(v)
            for row in tb.rows:
                for c in row.cells:
                    for p in c.paragraphs:
                        for run in p.runs:
                            run.font.size = Pt(7.5)
    doc.add_heading(f"{next(sec)}. Yöntem", 1)
    for line in case["method"]:
        doc.add_paragraph(clean(line), style="List Bullet")
    if case.get("limitations"):
        doc.add_heading(f"{next(sec)}. Sınırlamalar", 1)
        for line in case["limitations"]:
            doc.add_paragraph(clean(line), style="List Bullet")
    if case.get("parameters"):
        doc.add_heading(f"{next(sec)}. İnceleme parametreleri", 1)
        kv(case["parameters"])
    if case.get("tool"):
        doc.add_heading(f"{next(sec)}. Araç ve ortam (tekrarlanabilirlik)", 1)
        kv(tool_rows(case["tool"]))

    for idx, c in enumerate(case["chats"], 1):
        doc.add_page_break()
        doc.add_heading(clean(f"Sohbet {idx}: {c['name']}"), 1)
        doc.add_paragraph(clean(f"Tür: {c['type']} · JID: {c['jid'] or '—'} · Mesaj: {len(c['messages'])} · "
                                f"Kurtarılan: {c['recovered_count']} · Saatler: {tz_label(tz)}"))
        for j, m in enumerate(c["messages"], 1):
            p = fast_paragraph()
            p.paragraph_format.space_after = Pt(3)
            num = p.add_run(f"#{j} ")
            num.font.size = Pt(7)
            head = p.add_run(clean(f"[{fmt_dt(m['date'], tz)}] {m['sender']}: "))
            head.bold = True
            head.font.size = Pt(8.5)
            if m["from_me"]:
                head.font.color.rgb = RGBColor(0x0B, 0x6B, 0x3A)
            body = p.add_run(clean(m["content"]))
            body.font.size = Pt(9)
            if m["recovered"]:
                tag = p.add_run(clean(f"  ⟦{m['recovery_label']} — {m['recovery_source']}"
                                      f"{' — kısmi kayıt' if m['truncated'] else ''}"
                                      f" — SHA-256 {m['recovery_hash']}⟧"))
                tag.font.size = Pt(7)
                tag.font.color.rgb = RGBColor(0xB0, 0x00, 0x20)
                body.font.highlight_color = WD_COLOR_INDEX.YELLOW
            src = p.add_run(clean(f"  [UTC {fmt_utc(m['date'])} · ham {raw_time(m.get('raw_date'))}"
                                  + (f" · Z_PK {m['pk']}" if m["pk"] is not None and not m["recovered"] else "")
                                  + "]"))
            src.font.size = Pt(6.5)
            src.font.color.rgb = RGBColor(0x60, 0x60, 0x60)

    doc.add_page_break()
    doc.add_heading("Ek: İşlem (delil zinciri) kaydı", 1)
    chain = case.get("log_chain") or {}
    if chain:
        doc.add_paragraph(clean(f"Kayıtlar hash zinciriyle bağlıdır. Rapor anındaki kayıt sayısı: {chain.get('kayit')}, "
                                f"son kayıt hash'i: {chain.get('son_hash')}. Tam kayıt: islem_kaydi.jsonl"))
    for e in case["log"]:
        p = fast_paragraph(clean(log_line(e)))
        for run in p.runs:
            run.font.size = Pt(7.5)
    doc.add_page_break()
    doc.add_heading("Beyan ve imza", 1)
    doc.add_paragraph(clean(case.get("attestation") or ""))
    sign = doc.add_table(rows=4, cols=2)
    sign.style = "Table Grid"
    for i, (k, v) in enumerate((("İnceleyen", case["case_info"].get("İnceleyen uzman") or ""), ("Unvan / sicil", ""),
                                ("Tarih", ""), ("İmza", ""))):
        sign.rows[i].cells[0].text = k
        sign.rows[i].cells[1].text = clean(v)
    doc.add_paragraph()
    doc.add_paragraph(clean(case["disclaimer"]))
    doc.core_properties.title = "WhatsApp iOS Adli İnceleme Raporu"
    doc.core_properties.author = case["case_info"].get("İnceleyen uzman") or ""
    doc.save(path)


# --------------------------------------------------------------------------- #
# HTML
# --------------------------------------------------------------------------- #

def write_html(case: dict, path: str, tz: _dt.timezone) -> None:
    e = lambda s: html.escape(clean(s)).replace("\n", "<br>")  # noqa: E731

    def kv(d):
        return "<table class=kv>" + "".join(
            f"<tr><th>{e(k)}</th><td>{e(v)}</td></tr>" for k, v in d.items() if v not in (None, "")) + "</table>"

    parts = [f"""<!doctype html><html lang=tr><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>WhatsApp iOS Adli İnceleme Raporu</title><style>
:root{{--bg:#f4f6f5;--card:#fff;--ink:#16211d;--mut:#5b6b65;--line:#d5ddd9;--me:#e3f5e9;--rec:#fde4e4;--acc:#0b3d2e}}
@media (prefers-color-scheme:dark){{:root{{--bg:#101614;--card:#18201d;--ink:#e6eeea;--mut:#9aaaa3;--line:#2c3833;
--me:#17352a;--rec:#4a1f22;--acc:#7fd3a8}}}}
body{{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 -apple-system,Segoe UI,Arial,sans-serif}}
main{{max-width:900px;margin:auto;padding:16px}} h1{{font-size:22px}} h2{{color:var(--acc);margin-top:28px}}
.kv{{border-collapse:collapse;width:100%;background:var(--card);margin:6px 0 14px}}
.kv th,.kv td{{border:1px solid var(--line);padding:5px 8px;text-align:left;vertical-align:top;font-size:13px;
word-break:break-all}} .kv th{{width:34%;color:var(--mut);font-weight:600}}
.chat{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin:14px 0}}
.msg{{max-width:82%;margin:8px 0;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg)}}
.msg.me{{margin-left:auto;background:var(--me)}} .msg.rec{{background:var(--rec);border-color:#d77}}
.meta{{font-size:11.5px;color:var(--mut)}} .tag{{font-size:11px;font-weight:700;color:#c0263a}}
details summary{{cursor:pointer;font-weight:600}} .hash{{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px}}
</style></head><body><main>
<h1>WhatsApp (iOS) Adli İnceleme Raporu</h1>
<p class=meta>{e(case['meta']['arac'])} v{e(case['meta']['surum'])} · Rapor tarihi: {e(case['meta']['rapor_tarihi'])}
· Saatler {tz_label(tz)}</p>
<h2>Dosya ve inceleme bilgileri</h2>{kv(case['case_info'])}"""]
    if case.get("device"):
        parts.append(f"<h2>Cihaz / yedek bilgileri</h2>{kv(case['device'])}")
    parts.append("<h2>Delil dosyaları ve hash değerleri</h2>")
    for ev in case["evidence"]:
        parts.append(kv(evidence_rows(ev)))
    parts.append(f"<h2>Özet</h2>{kv(case['summary'])}")
    if case.get("keyword_terms"):
        parts.append("<h2>Anahtar kelime isabetleri</h2>")
        rows = "".join(f"<tr><td>{e(h['terim'])}</td><td>{h['sohbet_no']}. {e(h['sohbet'])}</td><td>{h['mesaj_no']}</td>"
                       f"<td>{e(fmt_dt(h['date'], tz))}</td><td>{e(h['gonderen'])}</td><td>{e(h['baglam'])}</td>"
                       f"<td>{e(h['durum'])}</td></tr>" for h in case.get("keyword_hits") or [])
        parts.append("<div style='overflow-x:auto'><table class=kv><tr><th>Terim</th><th>Sohbet</th><th>#</th>"
                     f"<th>Tarih</th><th>Gönderen</th><th>Bağlam</th><th>Durum</th></tr>{rows}</table></div>"
                     if rows else "<p>İsabet bulunamadı.</p>")
    parts.append("<h2>Yöntem</h2><ul>" + "".join(f"<li>{e(x)}</li>" for x in case["method"]) + "</ul>")
    if case.get("limitations"):
        parts.append("<h2>Sınırlamalar</h2><ul>" + "".join(f"<li>{e(x)}</li>" for x in case["limitations"]) + "</ul>")
    if case.get("parameters"):
        parts.append(f"<h2>İnceleme parametreleri</h2>{kv(case['parameters'])}")
    if case.get("tool"):
        parts.append(f"<h2>Araç ve ortam</h2>{kv(tool_rows(case['tool']))}")
    parts.append("<h2>Sohbetler</h2>")
    for c in case["chats"]:
        parts.append(f"<div class=chat><details {'open' if c['recovered_count'] else ''}><summary>{e(c['name'])} "
                     f"<span class=meta>({e(c['type'])}, {len(c['messages'])} mesaj, "
                     f"{c['recovered_count']} kurtarılan)</span></summary>")
        for j, m in enumerate(c["messages"], 1):
            cls = "msg" + (" me" if m["from_me"] else "") + (" rec" if m["recovered"] else "")
            tag = ""
            if m["recovered"]:
                tag = (f"<div class=tag>{e(m['recovery_label'])}</div><div class=meta>{e(m['recovery_source'])}"
                       f"<br><span class=hash>SHA-256 {e(m['recovery_hash'])}</span></div>")
            parts.append(f"<div class='{cls}'><div class=meta>#{j} · {e(fmt_dt(m['date'], tz))} · {e(m['sender'])}"
                         f"</div><div>{e(m['content'])}</div>{tag}<div class='meta hash'>UTC {e(fmt_utc(m['date']))}"
                         f" · ham {e(raw_time(m.get('raw_date')))}</div></div>")
        parts.append("</details></div>")
    parts.append("<h2>İşlem (delil zinciri) kaydı</h2><div class=hash>")
    for ent in case["log"]:
        parts.append(f"{e(log_line(ent))}<br>")
    parts.append(f"</div><h2>Beyan</h2><p>{e(case.get('attestation') or '')}</p>"
                 f"<p class=meta>{e(case['disclaimer'])}</p></main></body></html>")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("".join(parts))


# --------------------------------------------------------------------------- #
# CSV / JSON
# --------------------------------------------------------------------------- #

CSV_FIELDS = ["sohbet_no", "sohbet", "sohbet_jid", "mesaj_no", "tarih_yerel", "saat_dilimi", "tarih_utc",
              "ham_zaman_cocoa", "gonderen", "benden", "tur", "icerik", "kurtarildi", "kurtarma_turu",
              "kurtarma_kaynagi", "kayit_sha256", "z_pk", "stanza_id"]


def write_csv(case: dict, path: str, tz: _dt.timezone) -> None:
    with open(path, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow(CSV_FIELDS)
        for ci, c in enumerate(case["chats"], 1):
            for mi, m in enumerate(c["messages"], 1):
                w.writerow([
                    ci, c["name"], c["jid"], mi, fmt_dt(m["date"], tz), tz_label(tz), fmt_utc(m["date"]),
                    raw_time(m.get("raw_date")), m["sender"], "evet" if m["from_me"] else "hayır", m["type_label"], clean(m["content"]),
                    "evet" if m["recovered"] else "hayır", m["recovery_label"] or "", m["recovery_source"] or "",
                    m["recovery_hash"] or "", m["pk"] if m["pk"] is not None else "", m["stanza_id"] or "",
                ])


def write_json(case: dict, path: str) -> None:
    def conv(o):
        if isinstance(o, _dt.datetime):
            return o.isoformat()
        if isinstance(o, bytes):
            return o.hex()
        return str(o)

    with open(path, "w", encoding="utf-8") as fh:
        json.dump(case, fh, ensure_ascii=False, indent=1, default=conv)
