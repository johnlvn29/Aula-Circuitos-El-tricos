# Circuitos Elétricos — Portal Interativo de Física

Portal educacional para o ensino de Circuitos Elétricos (Corrente, Tensão, Potência, 1ª Lei de Ohm, 2ª Lei de Ohm e Geradores Elétricos), com laboratório virtual (**Tinkercad** + **PhET**) e coleta individual de respostas via **Firebase Firestore**.

## Regras do Firestore para copiar e colar

No Firebase Console, vá em **Firestore Database** > **Regras**, cole o bloco abaixo e clique em **Publicar** (troque `SEU_EMAIL_DO_PROFESSOR@gmail.com` pelo seu e-mail Google):

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /respostas_circuitos/{document} {
      allow create: if request.resource.data.nome is string
                    && request.resource.data.nome.size() >= 3
                    && request.resource.data.turma is string;
      allow read: if request.auth != null
                  && request.auth.token.email == "SEU_EMAIL_DO_PROFESSOR@gmail.com";
      allow update, delete: if false;
    }
  }
}
```
