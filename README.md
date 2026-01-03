# YHLO Maintenance - Système de Gestion de Maintenance Préventive

Application Flask pour la gestion de la maintenance préventive des équipements de laboratoire.

## Fonctionnalités

- Gestion des laboratoires (Labs)
- Gestion des maintenances préventives
- Checklists de maintenance pour machines 1800 et 1200
- Historique des maintenances
- Upload de fichiers PDF
- Notifications automatiques (2 jours avant la maintenance)

## Installation

1. Installer les dépendances :
```bash
pip install -r requirements.txt
```

2. Créer la base de données MySQL :
```sql
CREATE DATABASE maintenace_db;
```

3. Configurer la connexion à la base de données dans `app.py` si nécessaire :
```python
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:root@localhost/maintenace_db'
```

## Démarrage

Lancer le serveur :
```bash
python app.py
```

Le serveur démarre sur `http://localhost:5000`

## Endpoints principaux

- `GET /health` - Vérification de l'état du serveur
- `GET /labs` - Liste des laboratoires
- `POST /labs` - Créer un laboratoire
- `GET /maintenances` - Liste des maintenances
- `POST /maintenances` - Créer une maintenance
- `GET /maintenances/<id>/checklist` - Checklist d'une maintenance
- `PUT /checklist/<item_id>` - Mettre à jour un item de checklist

## Structure de la base de données

- **User** : Utilisateurs et administrateurs
- **Lab** : Laboratoires
- **PreventiveMaintenance** : Maintenances préventives
- **ChecklistItem** : Items de checklist
- **History** : Historique des actions

## Notes

- L'authentification admin est désactivée pour les routes CRUD (pour les tests)
- Un utilisateur admin est créé automatiquement au premier démarrage
- Le dossier `uploads` est créé automatiquement pour stocker les PDFs
