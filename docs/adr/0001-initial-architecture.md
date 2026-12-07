# ADR 0001 — Arquitetura inicial

**Status** Aceito

## Contexto

O produto precisa estrear com uma experiência integrada de organização doméstica e evoluir para múltiplas casas com autenticação e persistência real.

## Decisão

Organizar a SPA por funcionalidade e manter infraestrutura substituível por meio de contratos nos módulos que gravam dados. Usar TanStack Query para leitura e invalidação de dados, Zustand para preferências e React para estado local. Compor telas sobre tokens semânticos e primitivas locais no padrão Shadcn/Radix.

A sessão mock e os repositórios locais permitem desenvolver sem credenciais. O manifesto estático antecipa a identidade da PWA. Autenticação, Firestore, sincronização e service worker serão implementados com seus respectivos requisitos de segurança em fases futuras.

## Consequências

Dashboard, Rotinas e Compras compartilham as mesmas consultas. Implementações reais poderão substituir os adaptadores quando houver regras de autorização. Os dados locais têm escopo de demonstração e as demais áreas evoluirão conforme as necessidades do produto.
