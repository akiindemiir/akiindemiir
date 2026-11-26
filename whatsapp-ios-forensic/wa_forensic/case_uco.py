"""CASE/UCO (Cyber-investigation Analysis Standard Expression / Unified Cyber Ontology) JSON-LD dışa aktarımı.

CASE, adli bilişim araçları arasında veri değişimi için kullanılan açık standarttır (caseontology.org).
Bu çıktı; soruşturmayı, aracı, inceleyeni, cihazı, delil dosyalarını (hash'leriyle), edinim ve analiz
eylemlerini, delil numaralarını (provenance) ve mesajları gönderen/alıcı hesaplarıyla birlikte tanımlar.

Kimlikler (IRI) girdiden türetilen UUIDv5 değerleridir: aynı delil ve aynı araç sürümüyle aynı çıktı üretilir.
"""

from __future__ import annotations

import datetime as _dt
import json
import uuid

CASE_VERSION = "1.4.0"
_NS = uuid.UUID("6f1f1c8e-2a51-5b2e-9d7c-3c4a9a6a7b01")

CONTEXT = {
    "kb": "http://example.org/kb/",
    "case-investigation": "https://ontology.caseontology.org/case/investigation/",
    "uco-action": "https://ontology.unifiedcyberontology.org/uco/action/",
    "uco-core": "https://ontology.unifiedcyberontology.org/uco/core/",
    "uco-identity": "https://ontology.unifiedcyberontology.org/uco/identity/",
    "uco-observable": "https://ontology.unifiedcyberontology.org/uco/observable/",
    "uco-tool": "https://ontology.unifiedcyberontology.org/uco/tool/",
    "uco-types": "https://ontology.unifiedcyberontology.org/uco/types/",
    "uco-vocabulary": "https://ontology.unifiedcyberontology.org/uco/vocabulary/",
    "xsd": "http://www.w3.org/2001/XMLSchema#",
}


class _Graph:
    def __init__(self, seed: str):
        self.seed = seed
        self.nodes: list[dict] = []

    def iri(self, kind: str, key) -> str:
        return f"kb:{kind}-{uuid.uuid5(_NS, f'{self.seed}|{kind}|{key}')}"

    def add(self, node: dict) -> dict:
        self.nodes.append(node)
        return node


def _dt_lit(d) -> dict | None:
    if d is None:
        return None
    if isinstance(d, str):
        return {"@type": "xsd:dateTime", "@value": d}
    return {"@type": "xsd:dateTime", "@value": d.astimezone(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}


def _iso_utc(s: str) -> str:
    return s if s.endswith("Z") else s + "Z"


def _clean(d: dict) -> dict:
    return {k: v for k, v in d.items() if v not in (None, "", [])}


def build_case(case: dict) -> dict:
    info = case["case_info"]
    seed = "|".join([info.get("Dosya / soruşturma no", ""), info.get("İnceleme başlangıcı (UTC)", ""),
                     ",".join(e["sha256"] for e in case["evidence"])])
    g = _Graph(seed)
    tool = case.get("tool") or {}

    tool_node = g.add(_clean({
        "@id": g.iri("tool", tool.get("kaynak_kodu_sha256", "")),
        "@type": "uco-tool:Tool",
        "uco-core:name": tool.get("arac") or case["meta"]["arac"],
        "uco-tool:version": tool.get("surum") or case["meta"]["surum"],
        "uco-tool:toolType": "Edinim ve analiz",
        "uco-core:description": f"Kaynak kodu SHA-256: {tool.get('kaynak_kodu_sha256', '')}",
    }))
    examiner = None
    if info.get("İnceleyen uzman"):
        examiner = g.add({"@id": g.iri("identity", info["İnceleyen uzman"]), "@type": "uco-identity:Identity",
                          "uco-core:name": info["İnceleyen uzman"]})

    # Cihaz
    device_node = None
    dev = case.get("device") or {}
    if dev:
        apple = g.add({"@id": g.iri("org", "Apple"), "@type": "uco-identity:Organization", "uco-core:name": "Apple"})
        facets = [_clean({
            "@id": g.iri("facet-device", dev.get("UDID", "")), "@type": "uco-observable:DeviceFacet",
            "uco-observable:manufacturer": {"@id": apple["@id"]},
            "uco-observable:model": dev.get("Model") or dev.get("Model kodu (Product Type)"),
            "uco-observable:serialNumber": dev.get("Seri no"),
        })]
        if dev.get("IMEI"):
            facets.append({"@id": g.iri("facet-mobile", dev.get("UDID", "")), "@type": "uco-observable:MobileDeviceFacet",
                           "uco-observable:IMEI": dev["IMEI"]})
        device_node = g.add(_clean({
            "@id": g.iri("device", dev.get("UDID", "")), "@type": "uco-observable:Device",
            "uco-core:name": dev.get("Cihaz adı"),
            "uco-core:description": f"UDID {dev.get('UDID', '')}; iOS {dev.get('iOS sürümü', '')}",
            "uco-core:hasFacet": facets,
        }))

    # Delil dosyaları ve delil numaraları
    files = []
    for ev in case["evidence"]:
        fid = g.iri("file", ev["sha256"] + ev["rol"])
        hashes = [{"@id": g.iri("hash", ev["sha256"] + ev["rol"] + algo), "@type": "uco-types:Hash",
                   "uco-types:hashMethod": {"@type": "xsd:string", "@value": name},
                   "uco-types:hashValue": {"@type": "xsd:hexBinary", "@value": ev[algo].upper()}}
                  for algo, name in (("md5", "MD5"), ("sha1", "SHA1"), ("sha256", "SHA256"))]
        node = g.add({
            "@id": fid, "@type": "uco-observable:File",
            "uco-core:description": f"{ev.get('delil_no', '')} {ev['rol']}".strip(),
            "uco-core:hasFacet": [
                {"@id": g.iri("facet-file", fid), "@type": "uco-observable:FileFacet",
                 "uco-observable:fileName": ev["ad"],
                 "uco-observable:sizeInBytes": {"@type": "xsd:integer", "@value": int(ev["boyut"])}},
                {"@id": g.iri("facet-content", fid), "@type": "uco-observable:ContentDataFacet",
                 "uco-observable:hash": hashes},
            ],
        })
        files.append(node)
        if ev.get("delil_no"):
            g.add({"@id": g.iri("provenance", ev["delil_no"] + fid), "@type": "case-investigation:ProvenanceRecord",
                   "case-investigation:exhibitNumber": ev["delil_no"], "uco-core:object": [{"@id": fid}]})

    # Uygulama, hesaplar ve mesajlar
    app = g.add({"@id": g.iri("app", "WhatsApp"), "@type": "uco-observable:Application",
                 "uco-core:name": case.get("summary", {}).get("İncelenen uygulama", "WhatsApp")})
    accounts: dict[str, dict] = {}

    def account(ident: str, display: str | None) -> dict:
        if ident in accounts:
            return accounts[ident]
        aid = g.iri("account", ident)
        facets = [
            {"@id": g.iri("facet-account", ident), "@type": "uco-observable:AccountFacet",
             "uco-observable:accountIdentifier": ident},
            {"@id": g.iri("facet-appaccount", ident), "@type": "uco-observable:ApplicationAccountFacet",
             "uco-observable:application": {"@id": app["@id"]}},
        ]
        if display:
            facets.append({"@id": g.iri("facet-digital", ident), "@type": "uco-observable:DigitalAccountFacet",
                           "uco-observable:displayName": display})
        node = g.add({"@id": aid, "@type": "uco-observable:ApplicationAccount", "uco-core:hasFacet": facets})
        accounts[ident] = node
        return node

    owner = account("cihaz-sahibi", "Cihaz sahibi")
    messages = []
    for ci, chat in enumerate(case["chats"], 1):
        chat_acc = account(chat.get("jid") or f"sohbet-{ci}", chat["name"])
        for mi, m in enumerate(chat["messages"], 1):
            if m.get("from_me"):
                sender, recipient = owner, chat_acc
            else:
                sender = account(m.get("from_jid") or f"{chat.get('jid') or ci}:{m.get('sender')}", m.get("sender"))
                recipient = owner if not (chat.get("jid") or "").endswith("@g.us") else chat_acc
            mid = g.iri("message", f"{ci}|{mi}|{m.get('stanza_id')}|{m.get('raw_date')}|{m.get('recovery_hash')}")
            tags = ["kurtarildi", m["recovery_label"]] if m.get("recovered") else ["canli"]
            desc = f"Sohbet {ci}: {chat['name']} · mesaj #{mi} · {m.get('type_label', '')}"
            if m.get("recovered"):
                desc += f" · {m['recovery_label']} · {m.get('recovery_source', '')} · kayıt SHA-256 {m.get('recovery_hash')}"
            elif m.get("pk") is not None:
                desc += f" · ZWAMESSAGE Z_PK {m['pk']}"
            facet = _clean({
                "@id": g.iri("facet-message", mid), "@type": "uco-observable:MessageFacet",
                "uco-observable:messageText": m.get("content"),
                "uco-observable:sentTime": _dt_lit(m.get("date")),
                "uco-observable:from": {"@id": sender["@id"]},
                "uco-observable:to": [{"@id": recipient["@id"]}],
                "uco-observable:application": {"@id": app["@id"]},
                "uco-observable:messageID": m.get("stanza_id"),
            })
            messages.append(g.add({"@id": mid, "@type": "uco-observable:Message", "uco-core:description": desc,
                                   "uco-core:tag": tags, "uco-core:hasFacet": [facet]}))

    # Eylemler
    start = _iso_utc(info.get("İnceleme başlangıcı (UTC)", ""))
    end = _iso_utc(info.get("İnceleme bitişi (UTC)", ""))
    perf = {"uco-action:performer": {"@id": examiner["@id"]}} if examiner else {}
    acquisition = g.add(_clean({
        "@id": g.iri("action", "edinim"), "@type": "case-investigation:InvestigativeAction",
        "uco-core:name": "Edinim", "uco-core:description": " ".join(case["method"][:2]),
        "uco-action:startTime": _dt_lit(start), "uco-action:instrument": {"@id": tool_node["@id"]},
        "uco-action:object": [{"@id": device_node["@id"]}] if device_node else [],
        "uco-action:result": [{"@id": f["@id"]} for f in files], **perf,
    }))
    analysis = g.add(_clean({
        "@id": g.iri("action", "analiz"), "@type": "case-investigation:InvestigativeAction",
        "uco-core:name": "Analiz ve silinmiş kayıt kurtarma", "uco-core:description": " ".join(case["method"][2:]),
        "uco-action:endTime": _dt_lit(end), "uco-action:instrument": {"@id": tool_node["@id"]},
        "uco-action:object": [{"@id": f["@id"]} for f in files],
        "uco-action:result": [{"@id": m["@id"]} for m in messages], **perf,
    }))
    g.add(_clean({
        "@id": g.iri("investigation", info.get("Dosya / soruşturma no", "")),
        "@type": "case-investigation:Investigation",
        "uco-core:name": info.get("Dosya / soruşturma no") or "Adsız inceleme",
        "case-investigation:focus": "WhatsApp (iOS) mesaj incelemesi",
        "uco-core:description": info.get("Açıklama"),
        "uco-core:object": [{"@id": acquisition["@id"]}, {"@id": analysis["@id"]}],
    }))
    return {"@context": CONTEXT, "@graph": g.nodes}


def write_case(case: dict, path: str) -> None:
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(build_case(case), fh, ensure_ascii=False, indent=1)
