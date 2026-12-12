# NEXORA CONNECT

NEXORA CONNECT est un prototype de centre de contrôle pour surveiller la fiabilité des intégrations entre agents IA et outils métier.

## Version actuelle — v0.1

Cette première version est une interface web responsive en français, construite en HTML, CSS et JavaScript sans framework.

### Fonctionnalités de démonstration
- Tableau de bord avec indicateurs simulés.
- Liste d'intégrations et statuts fictifs.
- Activité récente et indice de fiabilité illustratif.
- Navigation entre les sections principales.
- Formulaire pour ajouter localement une intégration de démonstration.
- Mise en page adaptée au mobile.

## Important

**Aucune API externe n'est connectée.** Les chiffres, événements, statuts et intégrations préchargés sont des exemples fictifs. Le formulaire ajoute uniquement des éléments dans la page courante : les données ne sont pas enregistrées dans une base de données et ne sont pas partagées entre les visiteurs.

Cette version ne fournit pas encore d'authentification, de stockage persistant, de surveillance réelle, de gestion de secrets ni de journal d'audit de production.

## Lancer le prototype

Ouvrir `index.html` dans un navigateur moderne. Les polices sont chargées depuis Google Fonts ; une police système sera utilisée si elles ne sont pas disponibles.

## Prochaines étapes techniques
1. Définir le modèle de données et les rôles utilisateurs.
2. Ajouter un backend et une authentification sécurisée.
3. Construire un premier connecteur réel avec gestion sécurisée des clés.
4. Mettre en place des contrôles, alertes et journaux persistants.
5. Ajouter des tests automatisés et une documentation de sécurité.

Ne jamais placer de clés API, mots de passe ou secrets dans le code frontend ou dans ce dépôt.
