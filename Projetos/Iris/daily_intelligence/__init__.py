"""Notícias em tempo real: coleta (GDELT + RSS), deduplicação e envio para o RAG e o GraphRAG.

Fluxo: fontes → normalização → deduplicação (URL canônica + MinHash) → banco → trechos com
embeddings (rag/) → entidades e relações com evidência (graphrag/). Ver docs/NOTICIAS.md.
"""
