# B64X

Host web leve e offline-ready para **PlayStation 4** com suporte ao carregamento automático do **GoldHEN**, organizado e customizado por **barbosa64x** sobre a base original de **mansoor0x**.

## Firmwares suportados

Configurados por padrão na detecção automática (`index.html` / `assets/js/ui.js`) com patch e `goldhen.bin`:

- **13.02** (`patches/1302.bin` + `payloads/goldhen.bin`)
- **13.04** (`patches/1302.bin` + `payloads/goldhen.bin`)
- **13.50** (`patches/1350.bin` + `payloads/goldhen.bin`)
- **13.52** (`patches/1352.bin` + `payloads/goldhen.bin`)

> `js/ps4_offsets.js` também contém entradas experimentais/parciais para `11.00`, `11.50`, `12.00`, `12.02`, `12.50`, `12.52` e `13.00`, que exigem ajustes de offsets/payload antes de uso direto.

## Estrutura do projeto

```text
├── index.html             # Entrada: detecta firmware, gerencia cache offline e inicia o runner
├── cache.html             # Tela dedicada para instalação inicial do AppCache no PS4
├── jb.html                # Interface principal do B64X (stepper de etapas + modo ?log=1)
├── cache.appcache         # Manifesto de cache offline (HTML5 Application Cache)
├── assets/
│   ├── css/style.css      # Tema escuro unificado e responsivo para TV/PS4
│   └── js/ui.js           # Detecção de firmware, badges e progresso visual das etapas
├── js/
│   ├── jb.js              # Orquestrador principal do exploit, patch e payload
│   ├── core.js            # Primitiva WebKit
│   ├── mem.js             # Abstração de leitura/escrita em memória
│   ├── rpc_worker.js      # Web Worker auxiliar
│   ├── int64.js           # Utilitário de inteiros 64-bit
│   └── ps4_offsets.js     # Tabela de offsets por firmware
├── patches/               # Patches de kernel por firmware (*.bin)
└── payloads/
    └── goldhen.bin        # Payload GoldHEN
```

## Como usar / hospedar localmente

Como o projeto utiliza módulos ES (`<script type="module">`) e `fetch()`, ele precisa ser servido via HTTP (não funciona abrindo via `file://`).

Exemplo com Python:

```bash
python -m http.server 8080
```

Depois, no navegador do PS4, acesse `http://<IP-DO-SEU-PC>:8080`.

## Recursos de usabilidade

- **Modo Automático vs. Manual:** Na tela inicial (`index.html`), você pode alternar entre iniciar automaticamente após 2 segundos ou aguardar confirmação manual (preferência salva no navegador, ou via `?auto=0`).
- **Navegação por Controle / Teclado:** Foco automático no botão principal e navegação entre ações pelas setas / D-Pad (`X` ou `Enter` confirma).
- **Atalhos no runner (`jb.html`):** `L` alterna para o modo Log, `R` reinicia e `H` volta para a tela inicial.
- **Botão Atualizar Cache & Copiar Log:** Atualização manual do cache offline direto no menu inicial e botão para copiar o log completo no modo `?log=1`.

## Parâmetros de URL úteis

- `?auto=0` — Abre a página inicial em modo manual (não inicia automaticamente)
- `?log=1` — Abre o console completo passo a passo na tela
- `?verbose=1` — Exibe mensagens detalhadas sem encurtamento no log
- `?force=1` — Permite tentar a execução mesmo se o firmware não estiver na lista padrão
- `?payload=0` — Executa sem carregar o payload (`goldhen.bin`)
- `?patch=0` — Pula a etapa de aplicação do kernel patch
- `?telemetry=1` — Reativa o envio de logs via `POST /t` (desativado por padrão para hospedagem estática)

## Créditos

- **Interface, organização e marca B64X:** [barbosa64x](https://github.com/barbosa64x)
- **Exploit / Core original:** `mansoor0x`
