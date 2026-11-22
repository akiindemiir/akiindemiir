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


def tz_label(tz: _dt.timezone) -> str:
    off = tz.utcoffset(None)
    total = int(off.total_seconds() // 60)
    sign = "+" if total >= 0 else "-"
    total = abs(total)
    return f"UTC{sign}{total // 60:02d}:{total % 60:02d}"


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


def write_pdf(case: dict, path: str, tz: _dt.timezone, font: str | None = None) -> str:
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

    grid = TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#B8C4BF")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EEF3F1")),
        ("LEFTPADDING", (0, 0), (-1, -1), 4), ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ])

    def kv_table(d: dict, w1=48 * mm, w2=132 * mm):
        rows = [[Paragraph(T(k), small), Paragraph(T(v), small)] for k, v in d.items() if v not in (None, "")]
        if not rows:
            return Spacer(1, 1)
        t = Table(rows, colWidths=[w1, w2])
        t.setStyle(grid)
        return t

    story = []
    meta = case["meta"]
    story.append(Spacer(1, 18 * mm))
    story.append(Paragraph(T("WhatsApp (iOS) Adli İnceleme Raporu"), h1))
    story.append(Paragraph(T(f"{meta['arac']} v{meta['surum']} · Rapor tarihi: {meta['rapor_tarihi']}"), sub))
    story.append(Spacer(1, 8 * mm))

    sec = iter(range(1, 20))
    story.append(Paragraph(T(f"{next(sec)}. Dosya ve inceleme bilgileri"), h2))
    story.append(kv_table(case["case_info"]))
    if case.get("device"):
        story.append(Paragraph(T(f"{next(sec)}. Cihaz / yedek bilgileri"), h2))
        story.append(kv_table(case["device"]))

    story.append(Paragraph(T(f"{next(sec)}. Delil dosyaları ve bütünlük (hash) değerleri"), h2))
    for ev in case["evidence"]:
        d = {
            "Dosya": ev["ad"],
            "Rol": ev["rol"],
            "Boyut": f"{ev['boyut']:,} bayt".replace(",", "."),
            "MD5": ev["md5"],
            "SHA-1": ev["sha1"],
            "SHA-256": ev["sha256"],
        }
        for k in ("yedek_dosya_kimligi", "alan", "goreli_yol", "LastModified", "Birth", "dogrulama"):
            if ev.get(k):
                d[{"yedek_dosya_kimligi": "Yedek dosya kimliği (SHA-1 ad)", "alan": "Alan (domain)",
                   "goreli_yol": "Göreli yol", "LastModified": "Cihazda son değişiklik",
                   "Birth": "Cihazda oluşturulma", "dogrulama": "Son bütünlük doğrulaması"}[k]] = ev[k]
        story.append(KeepTogether([kv_table(d), Spacer(1, 3 * mm)]))

    story.append(Paragraph(T(f"{next(sec)}. Özet bulgular"), h2))
    story.append(kv_table(case["summary"]))
    story.append(Paragraph(T(f"{next(sec)}. Yöntem"), h2))
    for line in case["method"]:
        story.append(Paragraph(T("• " + line), small))

    if case.get("chat_index"):
        story.append(Paragraph(T(f"{next(sec)}. Sohbet listesi"), h2))
        rows = [[Paragraph(T(x), hdr) for x in ("#", "Sohbet", "Tür", "Mesaj", "Kurtarılan", "Son mesaj")]]
        for i, c in enumerate(case["chats"], 1):
            rows.append([Paragraph(str(i), small), Paragraph(T(c["name"]), small), Paragraph(T(c["type"]), small),
                         Paragraph(str(len(c["messages"])), small), Paragraph(str(c["recovered_count"]), small),
                         Paragraph(T(fmt_dt(c["last_date"], tz)), small)])
        t = LongTable(rows, colWidths=[8 * mm, 74 * mm, 20 * mm, 18 * mm, 22 * mm, 38 * mm], repeatRows=1)
        st = TableStyle([("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#B8C4BF")),
                         ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0B3D2E")),
                         ("VALIGN", (0, 0), (-1, -1), "TOP")])
        for i, c in enumerate(case["chats"], 1):
            if c["recovered_count"]:
                st.add("BACKGROUND", (4, i), (4, i), colors.HexColor("#FDE2E2"))
        t.setStyle(st)
        story.append(t)

    for idx, c in enumerate(case["chats"], 1):
        story.append(PageBreak())
        story.append(Paragraph(T(f"Sohbet {idx}: {c['name']}"), h2))
        story.append(Paragraph(T(f"Tür: {c['type']} · Kimlik (JID): {c['jid'] or '—'} · Mesaj: "
                                 f"{len(c['messages'])} · Kurtarılan: {c['recovered_count']} · "
                                 f"Saatler {tz_label(tz)}"), small))
        story.append(Spacer(1, 2 * mm))
        # Her mesaj tek satırlık bir tablo: reportlab'ın uzun tabloları sayfalara bölerken yaşadığı
        # karesel yavaşlamayı önler (yüz binlerce mesajda doğrusal süre).
        widths = [9 * mm, 25 * mm, 33 * mm, 78 * mm, 35 * mm]
        pad = [("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 3),
               ("RIGHTPADDING", (0, 0), (-1, -1), 3), ("TOPPADDING", (0, 0), (-1, -1), 2),
               ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]
        ht = Table([[Paragraph(T(x), hdr) for x in ("#", "Tarih / saat", "Gönderen", "İçerik", "Durum / kaynak")]],
                   colWidths=widths)
        ht.setStyle(TableStyle(pad + [("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#0B3D2E"))]))
        story.append(ht)
        st_plain = TableStyle(pad + [("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#C9D3CF"))])
        st_me = TableStyle(pad + [("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#C9D3CF")),
                                  ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#EAF6EE"))])
        st_rec = TableStyle(pad + [("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#C9D3CF")),
                                   ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FDE2E2"))])
        for j, m in enumerate(c["messages"], 1):
            if m["recovered"]:
                note = f"<b>{T(m['recovery_label'])}</b><br/>{T(m['recovery_source'])}"
                if m["truncated"]:
                    note += "<br/>(kısmi/kesik kayıt)"
                note += f"<br/>Ham kayıt SHA-256: {T(m['recovery_hash'][:16])}…"
            else:
                flags = ["Yıldızlı"] if m["starred"] else []
                if m["pk"] is not None:
                    flags.append(f"Z_PK {m['pk']}")
                note = T(" · ".join(flags))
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
    story.append(Paragraph(T("Ek: İşlem (delil zinciri) kaydı"), h2))
    for e in case["log"]:
        extra = ", ".join(f"{k}: {v}" for k, v in e.items() if k not in ("zaman_utc", "islem"))
        story.append(Paragraph(T(f"{e['zaman_utc']} — {e['islem']}" + (f" ({extra})" if extra else "")), mono))
    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph(T(case["disclaimer"]), small))

    footer_txt = f"Dosya no: {case['case_info'].get('Dosya / soruşturma no') or '—'}"

    def on_page(canvas, doc):
        canvas.saveState()
        canvas.setFont(reg, 7)
        canvas.setFillColor(colors.HexColor("#555555"))
        canvas.drawString(15 * mm, 9 * mm, footer_txt)
        canvas.drawRightString(A4[0] - 15 * mm, 9 * mm, f"Sayfa {doc.page}")
        canvas.restoreState()

    doc = SimpleDocTemplate(path, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=14 * mm,
                            bottomMargin=16 * mm, title="WhatsApp iOS Adli İnceleme Raporu",
                            author=case["case_info"].get("İnceleyen uzman") or "", creator=meta["arac"])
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
    fp.text = f"Dosya no: {case['case_info'].get('Dosya / soruşturma no') or '—'}    Sayfa "
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), "PAGE")
    r = OxmlElement("w:r")
    t = OxmlElement("w:t")
    t.text = "1"
    r.append(t)
    fld.append(r)
    fp._p.append(fld)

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
        d = {"Dosya": ev["ad"], "Rol": ev["rol"], "Boyut (bayt)": str(ev["boyut"]), "MD5": ev["md5"],
             "SHA-1": ev["sha1"], "SHA-256": ev["sha256"]}
        for k, lbl in (("yedek_dosya_kimligi", "Yedek dosya kimliği"), ("alan", "Alan"),
                       ("goreli_yol", "Göreli yol"), ("LastModified", "Cihazda son değişiklik"),
                       ("dogrulama", "Son bütünlük doğrulaması")):
            if ev.get(k):
                d[lbl] = ev[k]
        kv(d)
    doc.add_heading(f"{next(sec)}. Özet bulgular", 1)
    kv(case["summary"])
    doc.add_heading(f"{next(sec)}. Yöntem", 1)
    for line in case["method"]:
        doc.add_paragraph(clean(line), style="List Bullet")

    for idx, c in enumerate(case["chats"], 1):
        doc.add_page_break()
        doc.add_heading(clean(f"Sohbet {idx}: {c['name']}"), 1)
        doc.add_paragraph(clean(f"Tür: {c['type']} · JID: {c['jid'] or '—'} · Mesaj: {len(c['messages'])} · "
                                f"Kurtarılan: {c['recovered_count']} · Saatler {tz_label(tz)}"))
        for m in c["messages"]:
            p = fast_paragraph()
            p.paragraph_format.space_after = Pt(3)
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

    doc.add_page_break()
    doc.add_heading("Ek: İşlem (delil zinciri) kaydı", 1)
    for e in case["log"]:
        extra = ", ".join(f"{k}: {v}" for k, v in e.items() if k not in ("zaman_utc", "islem"))
        p = fast_paragraph(clean(f"{e['zaman_utc']} — {e['islem']}" + (f" ({extra})" if extra else "")))
        for run in p.runs:
            run.font.size = Pt(7.5)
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
        d = {"Dosya": ev["ad"], "Rol": ev["rol"], "Boyut (bayt)": ev["boyut"], "MD5": ev["md5"], "SHA-1": ev["sha1"],
             "SHA-256": ev["sha256"], "Yedek dosya kimliği": ev.get("yedek_dosya_kimligi"),
             "Doğrulama": ev.get("dogrulama")}
        parts.append(kv(d))
    parts.append(f"<h2>Özet</h2>{kv(case['summary'])}")
    parts.append("<h2>Sohbetler</h2>")
    for c in case["chats"]:
        parts.append(f"<div class=chat><details {'open' if c['recovered_count'] else ''}><summary>{e(c['name'])} "
                     f"<span class=meta>({e(c['type'])}, {len(c['messages'])} mesaj, "
                     f"{c['recovered_count']} kurtarılan)</span></summary>")
        for m in c["messages"]:
            cls = "msg" + (" me" if m["from_me"] else "") + (" rec" if m["recovered"] else "")
            tag = ""
            if m["recovered"]:
                tag = (f"<div class=tag>{e(m['recovery_label'])}</div><div class=meta>{e(m['recovery_source'])}"
                       f"<br><span class=hash>SHA-256 {e(m['recovery_hash'])}</span></div>")
            parts.append(f"<div class='{cls}'><div class=meta>{e(fmt_dt(m['date'], tz))} · {e(m['sender'])}</div>"
                         f"<div>{e(m['content'])}</div>{tag}</div>")
        parts.append("</details></div>")
    parts.append("<h2>İşlem kaydı</h2><div class=hash>")
    for ent in case["log"]:
        extra = ", ".join(f"{k}: {v}" for k, v in ent.items() if k not in ("zaman_utc", "islem"))
        parts.append(f"{e(ent['zaman_utc'])} — {e(ent['islem'])} {e('(' + extra + ')' if extra else '')}<br>")
    parts.append(f"</div><p class=meta>{e(case['disclaimer'])}</p></main></body></html>")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("".join(parts))


# --------------------------------------------------------------------------- #
# CSV / JSON
# --------------------------------------------------------------------------- #

CSV_FIELDS = ["sohbet", "sohbet_jid", "tarih_yerel", "tarih_utc", "gonderen", "benden", "tur", "icerik",
              "kurtarildi", "kurtarma_turu", "kurtarma_kaynagi", "ham_kayit_sha256", "z_pk", "stanza_id"]


def write_csv(case: dict, path: str, tz: _dt.timezone) -> None:
    with open(path, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow(CSV_FIELDS)
        for c in case["chats"]:
            for m in c["messages"]:
                w.writerow([
                    c["name"], c["jid"], fmt_dt(m["date"], tz),
                    m["date"].strftime("%Y-%m-%d %H:%M:%S") if m["date"] else "",
                    m["sender"], "evet" if m["from_me"] else "hayır", m["type_label"], clean(m["content"]),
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
