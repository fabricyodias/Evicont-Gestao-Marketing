[README (1).md](https://github.com/user-attachments/files/31434280/README.1.md)
# EVICONT · Plataforma de Marketing

Central de gestão do marketing da **EVICONT Contabilidade** — tarefas, calendário editorial, banco de ideias e relatórios de produtividade em um lugar só.

[![Status](https://img.shields.io/badge/status-prot%C3%B3tipo%20v0.2-orange)]()
[![Stack](https://img.shields.io/badge/stack-HTML%20%2B%20CSS%20%2B%20JS-1A1A1A)]()
[![License](https://img.shields.io/badge/license-Proprietary-7A726A)]()

---

## ✦ Funcionalidades

- **Login** com identificação do usuário. Ainda **não é autenticação real** — a senha não é validada em servidor e serve só para o fluxo de entrada.
- **Dashboard** com KPIs operacionais, prazos dos próximos 7 dias (mais o que já está atrasado) e postagens da semana. Clicar em qualquer item abre a edição.
- **Tarefas** — gestão completa de demandas com modelo de impacto (meta, motivo, contribuição, envolvidos), quadro, filtros por status, prioridade, área e quadro, e exclusão com desfazer.
- **Calendário editorial** — visão mensal com filtro por plataforma e quadro; clicar num dia agenda, clicar numa postagem edita.
- **Banco de Ideias** — cards com busca, filtro por categoria e quadro, e **"virar tarefa"** em um clique (opcionalmente arquivando a ideia).
- **Relatórios** — funil editorial, leitura automática do período e 6 gráficos (status, produção mensal, área, formato, quadro, responsável) com filtro de período.
- **Exportação `.xlsx`** — tarefas (respeitando os filtros ativos), calendário e relatório consolidado em 5 abas.
- **Responsivo** e com foco de teclado visível.

## ✦ Stack

- HTML5 semântico
- CSS3 puro (variáveis CSS, grid, flexbox)
- JavaScript vanilla (ES2020+, async/await)
- [Chart.js 4.4](https://www.chartjs.org/) — gráficos
- [SheetJS](https://sheetjs.com/) — exportação Excel
- Fontes: Instrument Serif + DM Sans (Google Fonts)
- Persistência: `localStorage` (navegador local)

## ✦ Estrutura

Arquivos na raiz — é o que o `index.html` referencia:

```
.
├── index.html         # Estrutura da aplicação
├── style.css          # Identidade visual EVICONT
├── app.js             # Lógica completa (state, views, persistência)
├── notion-data.js     # Dados importados do Notion (seed inicial)
└── README.md
```

## ✦ Modelo de dados

**Tarefa:** `titulo`, `area`, `quadro`, `responsavel`, `status`, `prioridade`, `prazo`, `dataConclusao`, `meta`, `motivo`, `contribuicao`, `stakeholders`, `observacoes`, `feedback` (link).

**Postagem:** `titulo`, `data`, `plataforma`, `tipo`, `status`, `quadro`, `etapa` (Atração / Consideração / Conversão), `link`, `observacoes`.

**Ideia:** `titulo`, `categoria`, `quadro`, `descricao`.

O campo **`etapa`** é o que alimenta o funil dos relatórios. Postagens sem etapa aparecem como pendentes de classificação — o funil avisa quantas são.

## ✦ Importação do Notion

O arquivo `notion-data.js` contém **73 itens** importados do workspace EVICONT:

- **25 tarefas** (base "Tarefas Diárias")
- **23 postagens** (base "Calendário de Conteúdo")
- **25 ideias** (base "Ideias Prontas")

**Última sincronização:** 29/05/2026

O seed roda **uma única vez**, controlado pela chave `evicont:seeded` no `localStorage`. Para reimportar: substitua o `notion-data.js` e remova essa chave (console do navegador: `localStorage.removeItem('evicont:seeded')`), depois recarregue.

## ✦ Como rodar localmente

```bash
git clone https://github.com/evicontcontabil-tech/Gestao-do-Marketing.git
cd Gestao-do-Marketing
python3 -m http.server 8000   # acesse http://localhost:8000
```

Abrir o `index.html` direto pelo `file://` também funciona.

## ✦ Publicação (GitHub Pages)

1. **Settings → Pages**
2. **Source:** `Deploy from a branch`
3. Branch `main` · pasta `/ (root)` · Salvar
4. Fica em `https://evicontcontabil-tech.github.io/Gestao-do-Marketing/`

## ✦ Limitação importante

Os dados vivem no `localStorage` de **cada navegador**. Duas pessoas que abrirem o site têm bases separadas e independentes: concluir uma tarefa não aparece para ninguém mais. Enquanto for uso individual, tudo bem — para uso em equipe, o backend é pré-requisito, não melhoria.

## ✦ Identidade visual

| Cor              | Hex       | Uso                          |
|------------------|-----------|------------------------------|
| Laranja EVICONT  | `#E8811A` | Cor primária, acentos        |
| Bege quente      | `#F5F1EC` | Fundo principal              |
| Preto profundo   | `#1A1A1A` | Sidebar, contraste, texto    |
| Verde            | `#4A7C59` | Status concluído             |
| Vermelho         | `#B8453A` | Atrasos, alertas             |

## ✦ Roadmap

- [x] Protótipo funcional com persistência local
- [x] Identidade visual EVICONT aplicada
- [x] Exportação `.xlsx` (Tarefas, Calendário, Relatório)
- [x] Funil editorial baseado na etapa da postagem
- [x] Ideia → tarefa em um clique
- [x] Layout responsivo
- [ ] Backend real com autenticação (Supabase)
- [ ] Multi-usuário (equipe EVICONT)
- [ ] Integração com APIs do Instagram e YouTube
- [ ] Notificações de prazo

## ✦ Changelog

### v0.2
- Corrigido: salvar ideia quebrava (`fd` não declarado).
- Corrigido: calendário exibia postagens um dia antes no fuso do Brasil (`toISOString` → data local).
- Corrigido: navegação de mês pulava meses quando a data corrente era dia 29–31.
- Corrigido: a tela de login era ignorada por um usuário demo criado na inicialização.
- Corrigido: o seed do Notion se repetia sempre que a lista de tarefas ficava vazia.
- Adicionado: exportação XLSX (3 botões), 6 gráficos, filtro de período, leitura automática do período.
- Adicionado: editar/excluir postagens e ideias, desfazer exclusão, campos do modelo de impacto, quadro em tarefas/postagens/ideias.
- Alterado: o funil deixou de contar tarefas por área e passou a medir o mix editorial por etapa da jornada.
- Adicionado: responsividade, foco de teclado visível, fechar modal com ESC e clique fora, estados vazios.

## ✦ Sobre

Projeto interno da **EVICONT Contabilidade**.
Desenvolvido por Fabricyo Dias.

---

> *EVICONT — o jeito certo de prosperar.*
