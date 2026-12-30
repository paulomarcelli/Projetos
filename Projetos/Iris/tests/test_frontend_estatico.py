"""O build do frontend servido pela API na mesma origem (Fase 6, hospedagem)."""

from __future__ import annotations

from fastapi.testclient import TestClient

from backend.main import create_app


def test_serve_o_build_com_fallback_do_spa_sem_engolir_a_api(make_settings, tmp_path):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<!doctype html><title>Iris</title>", "utf-8")
    (dist / "assets" / "app-123.js").write_text("console.log(1)", "utf-8")
    (tmp_path / "segredo.txt").write_text("não pode sair", "utf-8")
    app = create_app(make_settings(storage_dir=tmp_path / "pdfs", iris_frontend_dist=dist))
    with TestClient(app) as c:
        assert c.get("/health").json()["status"]
        r = c.get("/app/investigacoes/abc")
        assert r.status_code == 200 and "<title>Iris</title>" in r.text
        assert r.headers["cache-control"] == "no-cache"
        js = c.get("/assets/app-123.js")
        assert js.status_code == 200 and "immutable" in js.headers["cache-control"]
        assert "não pode sair" not in c.get("/../segredo.txt").text
        assert c.get("/auth/nao-existe").status_code == 404
        assert c.get("/auth/nao-existe").headers["content-type"].startswith("application/json")
        for rota in ("/fontes/nao-existe", "/fontes/busca/nada"):
            r = c.get(rota)
            assert r.status_code == 404 and r.headers["content-type"].startswith("application/json")
        assert c.get("/entrar").status_code == 200


def test_comprime_texto_e_nao_devolve_html_no_lugar_de_um_pedaco_antigo(make_settings, tmp_path):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<!doctype html><title>Iris</title>", "utf-8")
    script = "console.log('iris');\n" * 500
    (dist / "assets" / "app-123.js").write_text(script, "utf-8")
    (dist / "assets" / "foto-1.webp").write_bytes(b"0" * 5000)
    app = create_app(make_settings(storage_dir=tmp_path / "pdfs", iris_frontend_dist=dist))
    with TestClient(app) as c:
        js = c.get("/assets/app-123.js", headers={"Accept-Encoding": "gzip"})
        assert js.headers["content-encoding"] == "gzip" and js.text == script
        assert int(js.headers["content-length"]) < len(script) / 5
        assert "accept-encoding" in js.headers["vary"].lower()
        assert "immutable" in js.headers["cache-control"]
        assert js.headers["x-content-type-options"] == "nosniff"
        puro = c.get("/assets/app-123.js", headers={"Accept-Encoding": "identity"})
        assert "content-encoding" not in puro.headers and puro.text == script
        pedaco = {"Accept-Encoding": "gzip", "Range": "bytes=0-9"}
        parte = c.get("/assets/app-123.js", headers=pedaco)
        assert parte.status_code == 206 and parte.content == script.encode()[:10]
        foto = c.get("/assets/foto-1.webp", headers={"Accept-Encoding": "gzip"})
        assert "content-encoding" not in foto.headers
        velho = c.get("/assets/app-antigo.js")
        assert velho.status_code == 404 and velho.headers["cache-control"] == "no-store"
        assert c.head("/assets/app-123.js").status_code == 200


def test_sem_build_a_api_segue_sozinha(make_settings, tmp_path):
    app = create_app(
        make_settings(storage_dir=tmp_path / "pdfs", iris_frontend_dist=tmp_path / "x")
    )
    with TestClient(app) as c:
        assert c.get("/app").status_code == 404


def test_csp_libera_so_o_script_em_linha_do_build(make_settings, tmp_path):
    """B4 (rev6): o script do tema entra pelo hash; nenhum 'unsafe-inline' para scripts."""
    import base64
    import hashlib

    corpo = 'document.documentElement.dataset.tema = "claro";'
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text(f"<!doctype html><script>{corpo}</script>", "utf-8")
    app = create_app(make_settings(storage_dir=tmp_path / "pdfs", iris_frontend_dist=dist))
    esperado = base64.b64encode(hashlib.sha256(corpo.encode()).digest()).decode()
    with TestClient(app) as c:
        csp = c.get("/entrar").headers["content-security-policy"]
    script_src = next(p for p in csp.split("; ") if p.startswith("script-src"))
    assert f"'sha256-{esperado}'" in script_src and "unsafe-inline" not in script_src
