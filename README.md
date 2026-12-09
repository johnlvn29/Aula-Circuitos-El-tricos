# Circuitos Elétricos — Portal Interativo de Física

Portal educacional desenvolvido para o ensino de Eletrodinâmica e Circuitos Elétricos no Ensino Médio, com trilha conceitual, laboratório virtual (**Tinkercad** + **PhET**) e coleta individual de respostas via **Firebase Firestore**.

## Estrutura de Pastas

- `index.html`: página principal com os 6 módulos teóricos (Corrente, Tensão, Potência, 1ª Lei de Ohm, 2ª Lei de Ohm e Geradores Elétricos), laboratório virtual e roteiro de perguntas.
- `laboratorio.html`: página dedicada aos experimentos no Tinkercad (Semáforo) e simulações PhET.
- `professor.html`: painel protegido por login para leitura, filtro por turma e exportação em CSV das respostas dos estudantes.
- `css/style.css` e `css/laboratorio.css`: folhas de estilo responsivas.
- `js/app.js`: navegação responsiva e acompanhamento da trilha de estudo.
- `js/firebase-respostas.js`: integração com Firebase Firestore e Firebase Authentication.

---

## Passo a passo para configurar antes de publicar

### 1. Vincular seu experimento de Semáforo (Tinkercad)
1. Abra seu projeto de semáforo no **Tinkercad** e altere a visibilidade para **Público**.
2. Clique em **Compartilhar** → **Incorporar** e copie o código do projeto (ex.: `a1b2c3d4e5f`).
3. Nos arquivos `index.html` e `laboratorio.html`, substitua `SEU_CODIGO_DO_PROJETO` pelo código do seu projeto.

### 2. Configurar o Firebase (Plano Gratuito Spark)
1. Acesse [console.firebase.google.com](https://console.firebase.google.com/) e crie um projeto.
2. Adicione um aplicativo **Web (`</>`)** e copie o objeto `firebaseConfig`.
3. Cole essas credenciais no início do arquivo `js/firebase-respostas.js`.
4. No menu **Creation / Criação → Firestore Database**, crie o banco de dados em modo de produção.
5. Na aba **Regras (Rules)** do Firestore, cole as regras abaixo para permitir que os alunos enviem respostas, mas apenas você (autenticado) possa ler:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /respostas_circuitos/{document} {
      allow create: if request.resource.data.nome is string
                    && request.resource.data.nome.size() >= 3
                    && request.resource.data.turma is string;
      allow read: if request.auth != null;
      allow update, delete: if false;
    }
  }
}
```

6. No menu **Authentication → Sign-in method**, ative **E-mail/senha** e cadastre o seu e-mail e senha de professor na aba **Users** para acessar o `professor.html`.

### 3. Publicar no GitHub Pages
1. Extraia o conteúdo deste `.zip` e envie todos os arquivos e pastas (`index.html`, `laboratorio.html`, `professor.html`, `css/`, `js/`, `README.md`) para a raiz do seu repositório no GitHub.
2. No repositório, vá em **Settings → Pages**, escolha a branch `main` e pasta `/ (root)` e clique em **Save**.
