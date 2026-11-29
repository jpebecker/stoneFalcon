"""Primeiros passos (S08) e os guias que o "Saiba mais" abre."""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field
from sqlmodel import Session

from ..core.db import sessao
from ..core.identidade import Persona, usuario_atual
from ..observability import onboarding

rotas = APIRouter(prefix="/api/v1", tags=["primeiros-passos"])


@rotas.get("/primeiros-passos")
def primeiros_passos(pessoa: Persona = Depends(usuario_atual), s: Session = Depends(sessao)):
    return onboarding.progresso(s, pessoa)


class CustoVisto(BaseModel):
    execucao: str = Field(max_length=40)


@rotas.post("/primeiros-passos/custo")
def custo_visto(pedido: CustoVisto, pessoa: Persona = Depends(usuario_atual), s: Session = Depends(sessao)):
    return {"registrado": onboarding.ver_custo(s, pessoa, pedido.execucao)}


@rotas.get("/guias/{nome}", response_class=PlainTextResponse)
def guia(nome: str):
    """Documento público do repositório, aberto por um link comum (sem cabeçalho de pessoa). Só os nomes da lista."""
    arquivo = onboarding.GUIAS / (nome + ".md")
    if nome not in onboarding.NOMES_GUIAS or not arquivo.is_file():
        raise HTTPException(status_code=404, detail="Guia não encontrado.")
    return arquivo.read_text(encoding="utf-8")
