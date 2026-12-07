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
        assert c.get("/entrar").status_code == 200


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
