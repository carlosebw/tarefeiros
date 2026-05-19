# Tarefeiro — Contexto do projeto

Aplicativo mobile de gerenciamento de tarefas domésticas para famílias. Usuários criam uma família, adicionam tarefas, atribuem responsáveis e acompanham conclusões em tempo real.

## Stack

- **React Native + Expo SDK 52** com Expo Router (file-based routing)
- **TypeScript** estrito — sem `any`, sem `as unknown`
- **Firebase**: Auth, Firestore, Storage, Cloud Messaging (FCM)
- **Zustand** para estado global
- **TanStack Query v5** para cache e sincronização com Firestore
- **React Native Paper** para componentes de UI
- **NativeWind v4** para estilo utilitário (Tailwind no RN)
- **Zod** para validação de formulários
- **React Hook Form** para gerenciamento de formulários

## Estrutura de pastas

```
tarefeiro/
├── app/                        ← rotas (Expo Router)
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── signup.tsx
│   ├── (onboarding)/
│   │   ├── _layout.tsx
│   │   ├── create-family.tsx
│   │   └── join-family.tsx
│   ├── (main)/
│   │   ├── _layout.tsx         ← bottom tabs
│   │   ├── index.tsx           ← aba Hoje
│   │   ├── calendar.tsx
│   │   ├── history.tsx
│   │   └── family.tsx
│   └── _layout.tsx             ← root layout (AuthGate)
├── src/
│   ├── components/             ← componentes reutilizáveis
│   ├── hooks/                  ← custom hooks (useTasks, useFamily…)
│   ├── services/               ← acesso ao Firebase
│   │   ├── firebase.ts         ← inicialização (singleton)
│   │   ├── auth.ts
│   │   ├── tasks.ts
│   │   ├── families.ts
│   │   └── notifications.ts
│   ├── stores/                 ← zustand stores
│   │   ├── authStore.ts
│   │   └── familyStore.ts
│   ├── types/                  ← interfaces e tipos globais
│   │   └── index.ts
│   └── utils/                  ← helpers puros (formatDate, generateCode…)
├── functions/                  ← Cloud Functions (Node.js 20 + TypeScript)
│   └── src/
│       ├── index.ts
│       ├── notifications.ts
│       └── scheduler.ts
├── assets/
├── .env                        ← variáveis de ambiente (nunca commitar)
└── app.json
```

## Convenções de código

- Componentes: `PascalCase`, um por arquivo, export default
- Hooks: `useCamelCase`, sempre retornam objeto `{ data, isLoading, error, ... }`
- Serviços: funções puras exportadas nomeadas, sem classes
- Stores Zustand: uma slice por arquivo, export nomeado `useAuthStore`
- Nunca acessar Firebase diretamente de componentes — sempre via hook ou serviço
- Datas: usar `Date` nativo no TypeScript; converter para `Timestamp` só na camada de serviço
- IDs de documentos: sempre `string`, nunca número
- Tratar todo erro de Firestore com try/catch e relançar tipado

## Tipos principais (src/types/index.ts)

```ts
type TaskCategory = 'limpeza'|'cozinha'|'compras'|'lavanderia'|'jardim'|'manutencao'|'animais'|'outro'
type TaskPriority = 'low'|'normal'|'urgent'
type TaskStatus   = 'pending'|'done'|'skipped'
type RecurrenceFrequency = 'daily'|'weekly'|'monthly'

interface RecurrenceConfig {
  frequency: RecurrenceFrequency
  weekDays?: number[]    // 0=Dom…6=Sáb (quando weekly)
  dayOfMonth?: number    // 1–28 (quando monthly)
}

interface Task {
  id: string
  familyId: string
  title: string
  description?: string
  category: TaskCategory
  assignedTo?: string    // userId | undefined
  createdBy: string
  dueDate?: Date
  isRecurring: boolean
  recurrence?: RecurrenceConfig
  reminderEnabled: boolean
  reminderTime?: string  // "HH:mm"
  overdueNotification: boolean
  priority: TaskPriority
  status: TaskStatus
  points: number
  createdAt: Date
}

interface User {
  id: string; name: string; email: string
  avatarUrl?: string; fcmToken?: string
  familyId?: string; points: number; createdAt: Date
}

interface Family {
  id: string; name: string; inviteCode: string
  createdBy: string; createdAt: Date
  members: Record<string, 'admin'|'member'>
}
```

## Modelo Firestore

```
users/{userId}
families/{familyId}
tasks/{taskId}                    ← todas as tarefas da família (filtrar por familyId)
completions/{completionId}        ← registros de conclusão
completions/{completionId}/comments/{commentId}
```

Índices compostos necessários (criar no console Firebase):
- `tasks`: `familyId ASC` + `dueDate ASC`
- `tasks`: `familyId ASC` + `assignedTo ASC` + `dueDate ASC`
- `completions`: `familyId ASC` + `completedAt DESC`

## Variáveis de ambiente (.env)

```
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

Acessar via `process.env.EXPO_PUBLIC_*` — prefixo obrigatório para Expo expor ao bundle.

## Regras importantes

- Firestore Security Rules: usuário só lê/escreve documentos onde `familyId` bate com `users/{uid}.familyId`
- FCM no iOS requer Apple Developer Account + APNs — ignorar para testes iniciais em Android
- Tarefas recorrentes são geradas por Cloud Function agendada (não calcular no cliente)
- Plano Firebase Blaze obrigatório para Cloud Functions — configurar alerta de orçamento
