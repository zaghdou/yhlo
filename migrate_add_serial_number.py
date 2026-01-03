"""
Script de migration pour ajouter la colonne serial_number à la table preventive_maintenance
À exécuter une seule fois si la colonne n'existe pas encore
"""
from app import app, db
from sqlalchemy import text

with app.app_context():
    try:
        # Vérifier si la colonne existe déjà
        result = db.session.execute(text("""
            SELECT COUNT(*) as count 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'preventive_maintenance' 
            AND COLUMN_NAME = 'serial_number'
        """))
        column_exists = result.fetchone()[0] > 0
        
        if not column_exists:
            print("🔄 Ajout de la colonne serial_number...")
            db.session.execute(text("""
                ALTER TABLE preventive_maintenance 
                ADD COLUMN serial_number VARCHAR(100) NOT NULL DEFAULT '' AFTER description
            """))
            db.session.commit()
            print("✅ Colonne serial_number ajoutée avec succès")
        else:
            print("✅ La colonne serial_number existe déjà")
            
        # Vérifier si la colonne histories existe dans la relation
        print("\n✅ Migration terminée. Redémarrez le serveur Flask.")
    except Exception as e:
        print(f"❌ Erreur lors de la migration: {e}")
        db.session.rollback()
        # Si MySQL, essayer avec SQLite syntax
        try:
            print("🔄 Tentative avec syntaxe SQLite...")
            db.session.execute(text("""
                ALTER TABLE preventive_maintenance 
                ADD COLUMN serial_number VARCHAR(100) NOT NULL DEFAULT ''
            """))
            db.session.commit()
            print("✅ Colonne serial_number ajoutée avec succès (SQLite)")
        except Exception as e2:
            print(f"❌ Erreur SQLite aussi: {e2}")
            print("\n💡 Solution alternative: Supprimez le fichier maintenance.db et redémarrez Flask pour recréer les tables.")

