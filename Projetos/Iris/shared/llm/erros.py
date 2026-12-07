"""Erros próprios da camada de IA e a tradução dos erros do SDK compatível com a OpenAI.

As mensagens são fixas e citam só o nome do provedor: NUNCA o texto da exceção original, que pode
trazer a chave (ex.: "Incorrect API key provided: sk-...") ou trechos do pedido.
"""

from __future__ import annotations

import openai


class LLMError(Exception):
    """Erro genérico do provedor de IA."""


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


def traduzir_erro(erro: Exception, provedor: str, variavel_do_modelo: str) -> LLMError:
    """Converte um erro do SDK num erro próprio, com mensagem fixa."""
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
