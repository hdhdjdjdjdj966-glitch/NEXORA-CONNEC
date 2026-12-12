# NEXORA CONNECT

NEXORA CONNECT is a control-center prototype for monitoring the reliability of integrations between AI agents and business tools.

## Version actuelle — v0.1

This first version is a responsive English-language web interface built with HTML, CSS, and vanilla JavaScript.

### Fonctionnalités de démonstration
- Dashboard with simulated metrics.
- Integration list with sample statuses.
- Recent activity and illustrative reliability score.
- Navigation between the main sections.
- Form to add a demo integration locally.
- Mobile-responsive layout.

## Important

**No external APIs are connected.** The preloaded metrics, events, statuses, and integrations are fictional sample data. The form only adds items to the current page: data is not saved to a database or shared between visitors.

This version does not yet include authentication, persistent storage, real monitoring, secrets management, or a production audit log.

## Lancer le prototype

Open `index.html` in a modern browser. Fonts are loaded from Google Fonts; a system font will be used if they are unavailable.

## Prochaines étapes techniques
1. Define the data model and user roles.
2. Add a backend and secure authentication.
3. Build the first real connector with secure key management.
4. Implement monitoring checks, alerts, and persistent logs.
5. Add automated tests and security documentation.

Never place API keys, passwords, or secrets in frontend code or in this repository.
