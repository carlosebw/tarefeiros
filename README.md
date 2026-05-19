# Tarefeiro

Aplicativo mobile de gerenciamento de tarefas domésticas para famílias. Crie uma família, adicione tarefas, atribua responsáveis e acompanhe conclusões em tempo real.

## Stack

- **Expo SDK 54** + Expo Router (file-based routing)
- **TypeScript** estrito
- **Firebase** — Auth, Firestore, Storage, Cloud Messaging (FCM)
- **Zustand** — estado global
- **TanStack Query v5** — cache e sincronização com Firestore
- **React Native Paper** — componentes de UI
- **NativeWind v4** — estilos utilitários (Tailwind no React Native)
- **Zod** + **React Hook Form** — validação de formulários
- **Cloud Functions** (Node 20) — geração de tarefas recorrentes e notificações FCM

## Estrutura

```
tarefeiro/
├── app/                    ← rotas (Expo Router)
│   ├── (auth)/             ← login e cadastro
│   ├── (onboarding)/       ← criar/entrar em família
│   └── (main)/             ← tabs: Hoje, Calendário, Histórico, Família
├── src/
│   ├── components/
│   ├── hooks/              ← useTasks, useFamily
│   ├── services/           ← firebase, auth, tasks, families, notifications
│   ├── stores/             ← authStore, familyStore (Zustand)
│   ├── types/              ← interfaces e tipos do domínio
│   └── utils/              ← helpers de data, gerador de código de convite
└── functions/              ← Cloud Functions
    └── src/
        ├── notifications.ts
        └── scheduler.ts
```

## Pré-requisitos

- Node.js 20+
- Expo CLI (`npm install -g expo-cli`)
- Conta Firebase com projeto criado (plano Blaze para Cloud Functions)

## Configuração

1. Clone o repositório:
   ```bash
   git clone https://github.com/carlosebw/tarefeiros.git
   cd tarefeiros
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. Crie o arquivo `.env` na raiz com as credenciais do Firebase:
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   EXPO_PUBLIC_FIREBASE_APP_ID=
   ```

4. Execute o projeto:
   ```bash
   npm run android   # Android
   npm run ios       # iOS (requer macOS)
   ```

## Cloud Functions

```bash
cd functions
npm install
npm run deploy
```

> Requer Firebase CLI configurado e plano Blaze ativo.

## Modelo Firestore

```
users/{userId}
families/{familyId}
tasks/{taskId}
completions/{completionId}
  └── comments/{commentId}
```

Índices compostos necessários (criar no Firebase Console):

| Coleção     | Campos                                          |
|-------------|------------------------------------------------|
| `tasks`     | `familyId ASC` + `dueDate ASC`                  |
| `tasks`     | `familyId ASC` + `assignedTo ASC` + `dueDate ASC` |
| `completions` | `familyId ASC` + `completedAt DESC`           |
