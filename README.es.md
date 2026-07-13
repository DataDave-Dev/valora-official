# Valora

> Software de finanzas personales open source para llevar el control de tu dinero con detalle real — sin pagar por una app ni vivir dentro de una hoja de cálculo.

**[English version →](./README.md)**

Valora te ayuda a llevar el control de tus finanzas: registra ingresos, gastos, egresos, tarjetas de crédito, préstamos y más, con un alto nivel de detalle. Está pensado para quienes no quieren pagar por una aplicación financiera, pero tampoco quieren llevar todo en Excel.

## Visión

- **Gratis y abierto.** Una herramienta seria de finanzas personales que no cuesta nada y no esconde nada.
- **IA sin candados.** Modelos de IA gratuitos impulsan funciones inteligentes (recomendaciones de gasto, categorización automática de movimientos, análisis). ¿Prefieres un modelo frontera? Pon tu propia API key — sin fricción.
- **Multilenguaje.** Construido para hablar varios idiomas. El español ya está disponible; vienen más.
- **Detalle primero.** Registra lo que otras apps de presupuesto pasan por alto: tarjetas de crédito, préstamos y sus condiciones reales.

## Funciones

- Registro de ingresos, gastos y egresos
- Control de tarjetas de crédito y préstamos
- Registros con alto nivel de detalle
- Categorización y recomendaciones con IA _(planeado)_
- API key propia para modelos frontera _(planeado)_
- Soporte multilenguaje (español disponible)

## Stack técnico

| Capa       | Tecnología                                  |
| ---------- | ------------------------------------------- |
| Framework  | [Next.js 16](https://nextjs.org) (App Router), React 19 |
| Auth       | [better-auth](https://better-auth.com) (email/contraseña + Google OAuth) |
| Base de datos | SQLite con [Drizzle ORM](https://orm.drizzle.team) + better-sqlite3 |
| UI         | Tailwind CSS 4, shadcn/ui, Radix UI, lucide-react |
| Correo     | nodemailer (SMTP)                           |
| Lenguaje   | TypeScript                                  |

## Cómo empezar

### Requisitos

- Node.js 20+
- [pnpm](https://pnpm.io)

### Instalación local

```bash
# 1. Instalar dependencias
pnpm install

# 2. Crear tu .env (variables abajo)
cp .env.example .env   # si existe, si no créalo manualmente

# 3. Aplicar migraciones de la base de datos
pnpm db:migrate

# 4. Levantar el servidor de desarrollo
pnpm dev
```

La app corre en `http://localhost:3000`.

### Variables de entorno

```dotenv
# Auth
BETTER_AUTH_SECRET=tu-secreto-aleatorio
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth (opcional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Base de datos (por defecto ./data/valora.sqlite)
SQLITE_PATH=./data/valora.sqlite

# SMTP (envío de correos)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

### Scripts de base de datos

```bash
pnpm db:generate   # generar migraciones desde el schema
pnpm db:migrate    # aplicar migraciones
pnpm db:push       # empujar el schema directo (dev)
pnpm db:studio     # abrir Drizzle Studio
pnpm db:reset      # reiniciar la base de datos
pnpm db:backup     # respaldar la base de datos
```

### Desplegar en Vercel

Valora corre en Vercel, **pero ojo:** usa SQLite en el sistema de archivos local, que es efímero en el runtime serverless de Vercel — los datos no persisten entre despliegues/invocaciones. Para un despliegue real en Vercel, apunta `SQLITE_PATH` a un servicio SQLite persistente/en red (ej. [Turso](https://turso.tech)) o aloja en un servidor/VPS con disco persistente. Configura todas las variables de entorno de arriba en los ajustes del proyecto en Vercel.

## Contribuir

`main` está protegida — **sin pushes directos.** Todos los cambios pasan por Pull Requests.

1. Crea una rama desde `main`
2. Haz commits con [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `chore:`, ...)
3. Abre un PR contra `main`

Antes de abrir un PR:

```bash
pnpm lint
pnpm typecheck
```

## Licencia

[MIT](./LICENSE) © Alonso David De León Rodarte
