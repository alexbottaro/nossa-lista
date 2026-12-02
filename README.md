# NOSSA LISTA 🛒

App de lista de compras compartilhada para casal. Funciona no celular (Android e iPhone) como app instalado, **sem loja e sem conta de desenvolvedor**.

- **Lista:** produtos organizados por categoria. Você marca o que precisa comprar e, no mercado, desmarca o que já pegou.
- **Compras:** registro de cada compra com data, valor, supermercado e foto da nota, mais o total do mês e um gráfico dos últimos 6 meses.
- **Sincronização em tempo real** entre os dois celulares (Firebase), e funciona **offline** no mercado.

**Custo: R$ 0.** O app usa GitHub Pages (grátis) e o Firebase no plano gratuito *Spark*, que não pede cartão. A foto da nota é comprimida no celular (cerca de 50 a 300 KB) e salva no Firestore. Por isso o app **não usa o Firebase Storage**, que hoje exige o plano pago Blaze.

---

## Estrutura

```
index.html              página do app
css/styles.css          visual preto e azul
js/app.js               telas e regras do app
js/store.js             conexão com o Firebase e o modo demonstração
js/config.js            ← SUAS CHAVES DO FIREBASE (passo 4)
js/image.js             compressão da foto da nota
js/icons.js             ícones
sw.js                   service worker (offline e instalação)
manifest.webmanifest    nome, cores e ícones do app instalado
icons/                  ícones do app
firestore.rules         ← REGRAS DE SEGURANÇA (passo 3)
```

> **Testar antes de configurar:** com `js/config.js` vazio, o app abre em **modo demonstração**. Ele funciona por completo, mas os dados ficam só no aparelho. Você também pode forçar esse modo com `?demo` no fim do endereço.

---

## Passo a passo de publicação (cerca de 20 minutos)

### 1. Criar o projeto no Firebase
1. Acesse <https://console.firebase.google.com> e clique em **Criar projeto** (nome sugerido: `nossa-lista`).
2. O Google Analytics pode ser desativado.
3. O projeto já começa no plano **Spark (sem custo)**. **Não** faça upgrade.

### 2. Ativar o login com Google (Authentication)
1. No menu lateral, abra **Criação → Authentication → Vamos começar**.
2. Em **Método de login**, escolha **Google**, ative a opção, selecione seu e-mail como "e-mail de suporte" e clique em **Salvar**.
3. **Não é preciso cadastrar usuários.** Cada um entra com a própria conta Google (Gmail) no primeiro acesso. Quem pode ver a lista é definido pelas regras do passo 3.
4. Ative também **E-mail/senha** (fica como plano B; veja a nota do iPhone no passo 7).
5. *(Recomendado, depois que **os dois** já tiverem entrado uma vez)* Em **Configurações → Ações do usuário**, desmarque **Ativar criação (inscrição)**. Se você fizer isso antes, o primeiro login de quem ainda não entrou vai falhar.

### 3. Criar o banco de dados (Firestore)
1. No menu, abra **Criação → Firestore Database → Criar banco de dados**.
2. Escolha o local **southamerica-east1 (São Paulo)** e o **modo de produção**.
3. Abra a aba **Regras**, apague o conteúdo e cole o conteúdo do arquivo `firestore.rules`.
4. **Troque os dois e-mails de exemplo pelos Gmails de vocês, em letras minúsculas** (ex.: `alex@gmail.com`), e clique em **Publicar**.

### 4. Pegar as chaves do app web
1. Clique na engrenagem ⚙️ e depois em **Configurações do projeto**. Em **Seus apps**, clique no ícone **Web `</>`**.
2. Dê o apelido `Nossa Lista` (não precisa marcar o Firebase Hosting) e clique em **Registrar app**.
3. Copie os valores do bloco `firebaseConfig` e cole no arquivo **`js/config.js`**.

> As chaves do Firebase podem ficar públicas no GitHub. Quem protege os dados são as regras do passo 3.

### 5. Publicar no GitHub Pages
1. Em <https://github.com/new>, crie um repositório **público** chamado `nossa-lista`.
2. Na página do repositório, clique em **Add file → Upload files** e arraste **todo o conteúdo** desta pasta, mantendo as subpastas `css`, `js` e `icons`. Clique em **Commit changes**.
3. Abra **Settings → Pages**. Em **Source**, escolha **Deploy from a branch**, depois **Branch: main** e **/ (root)**, e clique em **Save**.
4. Em 1 ou 2 minutos o app estará em:
   **`https://SEU-USUARIO.github.io/nossa-lista/`**

### 6. Autorizar o domínio no Firebase (obrigatório para o login com Google)
Em **Authentication → Configurações → Domínios autorizados**, clique em **Adicionar domínio** e informe `SEU-USUARIO.github.io`. Sem isso, o botão "Entrar com Google" mostra o erro de domínio não autorizado.

### 7. Instalar no celular
- **Android (Chrome):** abra o endereço, toque no menu **⋮** e escolha **Instalar app** (ou **Adicionar à tela inicial**).
- **iPhone (Safari):** abra o endereço, toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.

Pronto: o app ganha ícone próprio e abre em tela cheia.

> **iPhone:** o login com Google em app instalado na tela inicial do iOS já teve falhas conhecidas. Se ao tocar em "Entrar com Google" a janela do Google não voltar para o app, use o plano B: em **Authentication → Usuários**, exclua a conta Google dessa pessoa (se já existir), clique em **Adicionar usuário** e cadastre o **mesmo Gmail** com uma senha. No app, toque em **"Entrar com e-mail e senha"**. Como as regras olham o e-mail, a lista é a mesma. Basta entrar uma vez: o app continua logado.

---

## Como usar

| Ação | Como fazer |
|---|---|
| Cadastrar produto | Botão **+** ou o **+** dentro de cada categoria |
| Marcar o que falta | Aba **Todos os itens** → toque no item (fica azul ✓) |
| No mercado | Aba **Comprar** → toque no que já pegou (some da lista; dá para **Desfazer**) |
| Editar ou excluir item | Toque nos **⋯** do item |
| Buscar | Campo de busca; se não existir, aparece o botão "Adicionar" |
| Registrar compra | Aba **Compras** → **+** → valor, data, mercado e foto da nota |
| Ver nota | Toque na compra → toque na foto para ampliar |
| Categorias | Aba **Ajustes**: criar, renomear, trocar ícone, reordenar, excluir |

## Atualizar o app depois
1. Altere os arquivos e envie de novo ao GitHub (**Upload files** substitui os arquivos antigos).
2. Em `sw.js`, aumente a versão (`nossa-lista-v1.0.1`, por exemplo).
3. Ao abrir o app, aparece o aviso **"Nova versão disponível → Atualizar"**.

## Limites do plano gratuito (Spark)
- Armazenamento: 1 GB, o que dá para milhares de fotos de nota.
- 50 mil leituras e 20 mil gravações por dia. Um casal usa uma fração mínima disso.

## Dados no Firestore
```
households/nossa-casa/categories/{id}  → name, emoji, order
households/nossa-casa/items/{id}       → name, qty, categoryId, needed
households/nossa-casa/purchases/{id}   → date, amountCents, store, note, hasReceipt
households/nossa-casa/receipts/{id}    → data (foto JPEG em base64; mesmo id da compra)
```
