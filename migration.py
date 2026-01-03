import sqlite3
import os

# Chemin de ta base de données
db_path = 'maintenance.db'  # Change si ton fichier s'appelle autrement

if not os.path.exists(db_path):
    print("Base de données non trouvée !")
    exit()

print("Connexion à la base de données...")
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Vérifier les colonnes de la table lab
cursor.execute("PRAGMA table_info(lab)")
columns = [col[1] for col in cursor.fetchall()]
print("Colonnes actuelles dans 'lab' :", columns)

if 'phone' not in columns:
    print("Ajout de la colonne 'phone' en cours...")
    cursor.execute("ALTER TABLE lab ADD COLUMN phone VARCHAR(20)")
    conn.commit()
    print("✓ Colonne 'phone' ajoutée avec succès ! Tes données sont conservées.")
else:
    print("✓ La colonne 'phone' est déjà présente.")

conn.close()
print("Migration terminée. Tu peux relancer ton application.")