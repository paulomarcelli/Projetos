"""Erros próprios da camada de IA e a tradução dos erros do SDK compatível com a OpenAI.

As mensagens são fixas e citam só o nome do provedor: NUNCA o texto da exceção original, que pode
trazer a chave (ex.: "Incorrect API key provided: sk-...") ou trechos do pedido.
"""

from __future__ import annotations

import openai


class LLMError(Exception):
    """Erro genérico do provedor de IA."""

    # O pedido chegou ao provedor e a resposta se perdeu: ele pode ter gerado, e cobrado.
    pode_ter_cobrado = False


class LLMNotConfiguredError(LLMError):
    """A chave de API não foi configurada."""


class LLMAuthenticationError(LLMError):
    """Chave recusada ou sem permissão."""


class LLMRateLimitError(LLMError):
    """Limite de requisições ou de cota atingido."""


class LLMSaldoInsuficienteError(LLMRateLimitError):
    """A conta do provedor está sem saldo (HTTP 402 na DeepSeek)."""


class LLMUnavailableError(LLMError):
    """Serviço fora do ar, sem resposta a tempo ou com falha de rede."""


class LLMRequestError(LLMError):
    """Pedido recusado (por exemplo, nome de modelo inexistente ou parâmetro inválido)."""


# Causas de falha de rede em que o pedido nem saiu daqui (o SDK usa httpx ou httpx2).
NEM_SAIU = {"ConnectError", "ConnectTimeout", "PoolTimeout"}


def resposta_se_perdeu(erro: Exception) -> bool:
    """O provedor recebeu o pedido, e a resposta não chegou: silêncio, conexão cortada ou 504."""
    if isinstance(erro, openai.APIConnectionError):  # inclui o tempo esgotado
        return type(erro.__cause__).__name__ not in NEM_SAIU
    return isinstance(erro, openai.APIStatusError) and erro.status_code == 504


def recusado_na_porta(erro: Exception) -> bool:
    """Limite, serviço fora do ar ou sem conexão: nada foi gerado, e repetir não custa."""
    de_passagem = openai.RateLimitError | openai.InternalServerError | openai.APIConnectionError
    return isinstance(erro, de_passagem) and not resposta_se_perdeu(erro)


def traduzir_erro(erro: Exception, provedor: str, variavel_do_modelo: str) -> LLMError:
    """Converte um erro do SDK num erro próprio, com mensagem fixa."""
    traduzido = _traduzir(erro, provedor, variavel_do_modelo)
    traduzido.pode_ter_cobrado = resposta_se_perdeu(erro)
    return traduzido


def _traduzir(erro: Exception, provedor: str, variavel_do_modelo: str) -> LLMError:
    if isinstance(erro, openai.AuthenticationError):
        return LLMAuthenticationError(f"A {provedor} recusou a chave de API.")
    if isinstance(erro, openai.PermissionDeniedError):
        return LLMAuthenticationError("A chave de API não tem permissão para este recurso.")
    if isinstance(erro, openai.RateLimitError):
        return LLMRateLimitError(f"Limite de requisições ou de cota da {provedor} atingido.")
    if isinstance(erro, openai.APIStatusError) and erro.status_code == 402:
        return LLMSaldoInsuficienteError(f"A conta da {provedor} está sem saldo.")
    if isinstance(
        erro, openai.APITimeoutError | openai.APIConnectionError | openai.InternalServerError
    ):
        return LLMUnavailableError(f"A {provedor} está indisponível ou não respondeu a tempo.")
    if isinstance(
        erro, openai.BadRequestError | openai.NotFoundError | openai.UnprocessableEntityError
    ):
        return LLMRequestError(
            f"A {provedor} recusou o pedido (confira o nome do modelo em {variavel_do_modelo})."
        )
    if isinstance(erro, openai.APIError):
        return LLMError(f"Erro inesperado na API da {provedor}.")
    return LLMError(f"Erro inesperado ao chamar a {provedor}.")
