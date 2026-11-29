"""F9.1 (v6): captura as telas do protótipo seguindo o roteiro do LEIA-ME (depois de "Reiniciar a demo").

Na v6 as telas mostram as fotos das personas e as abas novas: Roteiros e Perguntas da Ferramenta (só da Helena) e Plugins.

Pré-requisito: o app rodando em http://localhost:8765 (iniciar.bat). Modo simulado: sem chave nem internet.
Uso:  .venv/Scripts/python.exe capturar_telas.py          (todas)
      .venv/Scripts/python.exe capturar_telas.py deck     (Estúdio, ação sensível e Painel, que o deck usa)
      .venv/Scripts/python.exe capturar_telas.py novas    (só as telas da 8.4.0, que também vão para docs/prints/)
Saída: entregaveis/telas/*.png (1600×900). No fim, reinicia a demo de novo para deixar o app limpo.
"""
from __future__ import annotations

import os
import sys
import time
from pathlib import Path

import requests
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE = os.environ.get("STONEFALCON_URL", "http://localhost:8765").rstrip("/")   # outro endereço: STONEFALCON_URL=...
API = BASE + "/api/v1"
PASTA = Path(__file__).resolve().parents[1] / "telas"
PASTA.mkdir(exist_ok=True)
PRINTS = Path(__file__).resolve().parents[2] / "docs" / "prints"


def api(metodo, caminho, quem, corpo=None):
    r = requests.request(metodo, API + caminho, headers={"X-Usuario": quem}, json=corpo, timeout=60)
    r.raise_for_status()
    return r.json()


def agente(nome_parcial: str) -> str:
    for a in api("GET", "/agentes", "helena"):
        if nome_parcial.lower() in a["nome"].lower():
            return a["id"]
    raise LookupError(nome_parcial)


op = webdriver.ChromeOptions()
op.add_argument("--headless=new")
op.add_argument("--window-size=1600,900")
op.add_argument("--force-device-scale-factor=1.5")
op.add_argument("--hide-scrollbars")
nav = webdriver.Chrome(options=op)
espera = WebDriverWait(nav, 20)


def entrar(quem: str):
    nav.get(BASE + "/")
    nav.execute_script("localStorage.setItem('stonefalcon.perfil', arguments[0]);", quem)


def abrir(caminho: str, quem: str, aguardar_texto: str | None = None, pausa=1.5):
    entrar(quem)
    nav.get(BASE + caminho)
    if aguardar_texto:
        espera.until(EC.presence_of_element_located((By.XPATH, "//*[contains(normalize-space(.), %r)]" % aguardar_texto)))
    time.sleep(pausa)


def foto(nome: str):
    nav.save_screenshot(str(PASTA / (nome + ".png")))
    print("ok", nome)


def clicar_texto(texto: str, tag="*"):
    el = espera.until(EC.element_to_be_clickable((By.XPATH, "//%s[contains(normalize-space(.), %r)]" % (tag, texto))))
    nav.execute_script("arguments[0].scrollIntoView({block:'center'});", el)
    el.click()


def foto_nova(nome: str, elemento=None):
    """As telas da 8.4.0 vão para os entregáveis e para os prints dos documentos."""
    imagem = elemento.screenshot_as_png if elemento else nav.get_screenshot_as_png()
    for pasta in (PASTA, PRINTS):
        (pasta / (nome + ".png")).write_bytes(imagem)
    print("ok", nome)


def rolar_ate(xpath: str):
    el = espera.until(EC.presence_of_element_located((By.XPATH, xpath)))
    nav.execute_script("arguments[0].scrollIntoView({block:'center'});", el)
    time.sleep(1)
    return el


def novas():
    """8.4.0: primeiros passos, fluxograma, recibo, qualidade, uso, escada de integração e tela de decisão (com o piloto simulado)."""
    api("POST", "/demo/reiniciar", "helena")
    abrir("/", "marina", "Primeiros passos", pausa=2)
    foto_nova("22-primeiros-passos")
    piloto = api("POST", "/demo/piloto", "helena")["piloto"]
    triagem = next(p["id"] for p in api("GET", "/processos", "rafael") if p["nome"] == "Triagem de chargebacks")
    abrir("/processos/%s" % triagem, "rafael", "Antes e depois", pausa=2)
    clicar_texto("Antes e depois", "button")
    time.sleep(1.5)
    foto_nova("23-fluxograma")
    abrir("/execucoes/%s?aba=porque" % piloto["recibos"]["v2"], "rafael", "Confere com a trilha", pausa=2)
    foto_nova("24-recibo")
    abrir("/saude", "rafael", "por versão", pausa=2)
    rolar_ate("//*[contains(text(), 'por versão')]")
    foto_nova("25-qualidade")
    abrir("/financas?aba=uso", "helena", "Adoção semanal", pausa=2)
    clicar_texto("90 dias", "button")
    espera.until(EC.presence_of_element_located((By.XPATH, "//*[contains(., 'Adoção semanal')]")))
    time.sleep(6)
    foto_nova("26-uso")
    abrir("/plugins", "marina", "degrau", pausa=2)
    rolar_ate("//span[contains(normalize-space(.), 'degrau 1')]")
    foto_nova("27-escada-de-integracao")
    nav.set_window_size(2100, 1300)      # largura em que o quadro de decisão aparece no tamanho cheio
    abrir("/decisao", "helena", "Recomendação", pausa=3)
    nav.execute_script("document.querySelector('main').style.maxWidth = 'none';")   # o app limita o miolo a 1400 px
    time.sleep(1.5)
    quadro = nav.find_element(By.CSS_SELECTOR, "[data-testid=quadro-decisao]")
    nav.execute_script("arguments[0].scrollIntoView({block:'start'}); document.querySelector('header').style.display = 'none';", quadro)
    time.sleep(1)
    foto_nova("28-tela-de-decisao", quadro)
    nav.set_window_size(1600, 900)


def deck():
    """Os prints antigos que o deck ainda usa (Estúdio, ação sensível e Painel), na versão atual e com o piloto simulado."""
    api("POST", "/demo/reiniciar", "helena")
    abrir("/estudio", "marina", "Montar meu agente")
    clicar_texto("Troca de maquininha com estoque", "button")
    clicar_texto("Montar o processo", "button")
    espera.until(EC.presence_of_element_located((By.CSS_SELECTOR, ".react-flow__node")))
    time.sleep(2)
    nav.execute_script("document.querySelector('.react-flow').scrollIntoView({block:'center'});")
    time.sleep(1.5)
    foto("01-estudio-canvas")
    api("POST", "/demo/piloto", "helena")
    triagem = next(p["id"] for p in api("GET", "/processos", "rafael") if p["nome"] == "Triagem de chargebacks")
    exe = api("POST", "/processos/%s/executar" % triagem, "rafael", {"entrada": {"lojista_id": "L1003"}})
    abrir("/execucoes/%s" % exe["id"], "rafael", "Confirmar", pausa=2)
    rolar_ate("//button[contains(normalize-space(.), 'Confirmar')]")
    foto("02-execucao-acao-sensivel")
    abrir("/painel", "helena", "ROI", pausa=3)
    foto("06-painel-executivo")


if "deck" in sys.argv[1:]:
    try:
        deck()
    finally:
        nav.quit()
        api("POST", "/demo/reiniciar", "helena")
    sys.exit(0)


if "novas" in sys.argv[1:]:
    try:
        novas()
    finally:
        nav.quit()
        api("POST", "/demo/reiniciar", "helena")
    sys.exit(0)


try:
    api("POST", "/demo/reiniciar", "helena")

    # 1. Estúdio: exemplo -> montar -> canvas
    abrir("/estudio", "marina", "Montar meu agente")
    clicar_texto("troca de maquininha", "button")
    time.sleep(0.5)
    clicar_texto("Montar meu agente", "button")
    espera.until(EC.presence_of_element_located((By.XPATH, "//*[contains(., 'Testar no sandbox') or contains(., 'Publicar')]")))
    time.sleep(2.5)
    foto("01-estudio-canvas")

    # 2. Agente com ação sensível (Rafael, L1003): para pedindo confirmação
    tri = agente("chargeback")
    exe = api("POST", "/agentes/%s/executar" % tri, "rafael", {"entrada": {"lojista_id": "L1003"}})
    abrir("/execucoes/%s" % exe["id"], "rafael", "Confirmar", pausa=2)
    foto("02-execucao-acao-sensivel")
    nav.execute_script("window.scrollTo(0, 0)")

    # 3. Saúde e alerta: Lucas derruba o cadastro; Marina executa; a execução escala e o alerta chega
    api("POST", "/ferramentas/consultar_lojista/falha", "lucas", {"falha": "fora_do_ar"})
    duv = agente("dúvidas")
    for _ in range(3):
        api("POST", "/agentes/%s/executar" % duv, "marina", {"entrada": {"lojista_id": "L1001", "pergunta": "Quando cai meu repasse?"}})
    abrir("/saude", "marina", "Saúde", pausa=2.5)
    foto("03-saude-alerta")
    abrir("/alertas", "marina", "lerta", pausa=2)
    foto("04-alertas")
    api("POST", "/ferramentas/consultar_lojista/falha", "lucas", {"falha": None})

    # 4. Governança: auditoria com cadeia íntegra
    abrir("/auditoria", "lucas", "íntegra", pausa=2)
    foto("05-auditoria")

    # 5. Gestão: painel executivo (5 critérios), finanças e calculadora
    abrir("/painel", "helena", "ROI", pausa=3)
    foto("06-painel-executivo")
    abrir("/financas", "helena", "roteador", pausa=3)
    foto("07-financas")
    abrir("/financas/calculadora", "helena", "Payback", pausa=3)
    foto("08-calculadora")
    abrir("/ferramentas", "lucas", "Reter repasses", pausa=2)
    foto("09-catalogo")

    # 6. v6: acesso por perfil e marketplace de plugins
    abrir("/roteiros", "helena", "Roteiros guiados", pausa=2)
    foto("10-roteiros-helena")
    abrir("/perguntas", "helena", "Perguntas da Ferramenta", pausa=2)
    foto("11-perguntas-da-ferramenta")
    abrir("/plugins", "marina", "Plugins", pausa=2)
    foto("12-plugins-vitrine")
    # Thiago integra o Slack, cria o agente da troca de maquininha (que avisa o canal) e o usa: a página do Slack mostra a mensagem
    api("POST", "/roteiros/thiago/reiniciar", "thiago")
    api("POST", "/plugins/slack/integrar", "thiago")
    descricao = ("Quando o lojista pede troca de maquininha eu confiro o cadastro, a regra de troca e o estoque do modelo ao mesmo tempo, "
                 "abro o chamado na logística, aviso o lojista e aviso o canal da logística no Slack. Levo uns 12 minutos.")
    bp = api("POST", "/estudio/sugerir", "thiago", {"descricao": descricao})["blueprint"]
    ag = api("POST", "/agentes", "thiago", {"blueprint": bp, "nota": "captura"})["id"]
    api("POST", "/agentes/%s/publicar" % ag, "thiago")
    api("POST", "/agentes/%s/executar" % ag, "thiago", {"entrada": {"lojista_id": "L1003", "modelo": "Maquininha Smart",
                                                                   "relato": "A tela ficou preta e a maquininha não liga mais."}})
    abrir("/plugins/slack", "thiago", "Visão consolidada", pausa=3)
    foto("13-plugin-slack-consolidado")

    # 7. v7: atalho da extensão, Estúdio com vários provedores, trilha do balanceador, Mapa de IA e Finanças por provedor
    api("POST", "/roteiros/pitch/reiniciar", "thiago")      # Google Sheets e Slack já integrados pelo Thiago
    nav.get(BASE + "/")
    abrir("/demo/planilha?perfil=thiago", "thiago", "Pedidos de troca", pausa=1.5)
    clicar_texto("Abrir o StoneFalcon", "button")
    nav.switch_to.frame(espera.until(EC.presence_of_element_located((By.ID, "sf-quadro"))))
    espera.until(EC.presence_of_element_located((By.XPATH, "//*[contains(., 'a partir desta planilha')]")))
    nav.switch_to.default_content()
    time.sleep(1.5)
    foto("14-atalho-extensao")

    desc = "Ler a planilha de pedidos de troca de maquininha e tratar o primeiro pedido pendente. Levo uns 12 minutos."
    nav.get(BASE + "/")
    entrar("thiago")
    nav.execute_script("sessionStorage.setItem('stonefalcon.rascunho', JSON.stringify({texto: arguments[0], fonte: {tipo: 'planilha', url: 'local:pedidos-troca'}}));", desc)
    nav.get(BASE + "/estudio")
    espera.until(EC.presence_of_element_located((By.XPATH, "//*[contains(., 'Como o agente vai trabalhar')]")))
    time.sleep(2)
    clicar_texto("Abrir chamado na logística")
    time.sleep(1.5)
    foto("15-estudio-multiprovedor")

    sug = api("POST", "/estudio/sugerir", "thiago", {"descricao": desc, "fonte": {"tipo": "planilha", "url": "local:pedidos-troca"}})
    ag = api("POST", "/agentes", "thiago", {"blueprint": sug["blueprint"], "nota": "captura v7"})["id"]
    api("POST", "/agentes/%s/publicar" % ag, "thiago")
    rot = api("POST", "/agentes/%s/rotinas" % ag, "thiago", {"frequencia": "semanal", "dia_semana": 0, "hora": 9, "minuto": 0,
                                                            "entrada": {"planilha": "local:pedidos-troca"}})
    exe = api("POST", "/rotinas/%s/rodar" % rot["id"], "thiago")["execucao"]
    abrir("/execucoes/%s" % exe, "thiago", "Abrir chamado na logística", pausa=2)
    clicar_texto("Abrir chamado na logística", "button")
    time.sleep(1)
    nav.execute_script("document.querySelectorAll('details').forEach((d) => d.open = true);")
    time.sleep(1)
    foto("16-trilha-balanceador")

    api("POST", "/rotinas/relogio", "helena", {"avancar_horas": 24 * 7})
    abrir("/mapa", "helena", "Mapa de IA", pausa=4)
    foto("17-mapa-de-ia")
    api("POST", "/balanceador/provedores/anthropic/falha", "helena", {"fora": True})
    api("POST", "/balanceador/simular-carga", "helena", {"passos": 300})
    abrir("/saude", "helena", "Balanceador de modelos", pausa=3)
    foto("18-saude-balanceador-queda")
    api("POST", "/balanceador/provedores/anthropic/falha", "helena", {"fora": False})
    abrir("/financas", "helena", "por provedor", pausa=3)
    foto("19-financas-por-provedor")
    novas()
finally:
    nav.quit()
    try:
        api("POST", "/demo/reiniciar", "helena")
    except Exception as e:   # noqa: BLE001
        print("aviso: não reiniciou a demo:", e)
