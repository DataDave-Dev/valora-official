# Email adapter

Capa de envio de emails desacoplada del vendor. El dominio auth solo conoce la interfaz `EmailAdapter`; las implementaciones concretas viven aqui y se eligen por env.

## Archivos

- `adapter.ts` — interfaz `EmailAdapter` y tipo `EmailMessage`.
- `console-adapter.ts` — `ConsoleEmailAdapter`. Imprime los emails por stdout. Usado en dev o como fallback cuando no hay SMTP configurado.
- `smtp-adapter.ts` — `SmtpEmailAdapter`. Usa `nodemailer` para envio SMTP generico. Compatible con cualquier proveedor que exponga SMTP (Gmail, Mailgun, SES via SMTP, Postmark, Resend SMTP, etc.).
- `index.ts` — `getEmailAdapter()`. Si `SMTP_HOST` esta definido, instancia SMTP. Si no, instancia console. El resultado se cachea para evitar reinstanciar nodemailer en cada envio.

## Reglas

- Ningun codigo fuera de `backend/email/**` debe importar `nodemailer`. Si se necesita un nuevo proveedor, se anade como adaptador aqui y se selecciona en `getEmailAdapter()`.
- En dev, el adapter por defecto es console. En prod, si no se define `SMTP_HOST`, se loguea un warning y se usa console (los emails no salen del proceso).
- El adapter nunca debe filtrar stack traces al usuario. Los errores se traducen a `internal_error` en la capa de servicios.

## Configuracion SMTP recomendada

| Variable | Default | Notas |
| --- | --- | --- |
| `SMTP_HOST` | — | obligatorio para envio real. |
| `SMTP_PORT` | 587 | 587 = STARTTLS, 465 = TLS implicito (con `SMTP_SECURE=true`). |
| `SMTP_SECURE` | false | true si el puerto espera TLS desde el inicio (465). |
| `SMTP_USER` | — | usuario SMTP. |
| `SMTP_PASS` | — | password o app-password. |
| `SMTP_FROM` | `SMTP_USER` | direccion From. |

## Ejemplos por proveedor

```bash
# Mailgun
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@tu-dominio.com
SMTP_PASS=<password>

# Resend (vía SMTP)
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=resend
SMTP_PASS=<api-key>
SMTP_FROM=hola@tu-dominio.com

# SES (vía SMTP)
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=<smtp-user>
SMTP_PASS=<smtp-pass>

# Postmark
SMTP_HOST=smtp.postmarkapp.com
SMTP_PORT=587
SMTP_USER=<server-token>
SMTP_PASS=<server-token>
SMTP_FROM=hola@tu-dominio.com
```
