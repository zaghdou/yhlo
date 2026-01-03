"""
Script de test pour vérifier la création de labos
Exécutez ce script pour tester directement le backend Flask
"""

import requests
import json

BASE_URL = 'http://localhost:5000'
ADMIN_USER_ID = '1'

def test_create_lab():
    """Test la création d'un labo"""
    print("\n" + "="*60)
    print("🧪 TEST DE CRÉATION DE LABO")
    print("="*60)
    
    # 1. Vérifier que le serveur répond
    print("\n1️⃣ Test de connexion au serveur...")
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=5)
        if response.status_code == 200:
            print("   ✅ Serveur accessible")
        else:
            print(f"   ⚠️ Serveur répond mais avec le code {response.status_code}")
    except Exception as e:
        print(f"   ❌ Impossible de se connecter: {e}")
        print("   → Vérifiez que Flask est démarré: python app.py")
        return False
    
    # 2. Vérifier qu'un admin existe
    print("\n2️⃣ Vérification de l'utilisateur admin...")
    print(f"   User-ID utilisé: {ADMIN_USER_ID}")
    
    # 3. Créer un labo de test
    print("\n3️⃣ Création d'un labo de test...")
    lab_data = {
        'name': 'Labo Test',
        'code': 'TEST',
        'day': 'Lundi',
        'date': '2024-01-01'
    }
    
    headers = {
        'Content-Type': 'application/json',
        'User-ID': ADMIN_USER_ID
    }
    
    print(f"   Données envoyées: {json.dumps(lab_data, indent=2)}")
    print(f"   Headers: {headers}")
    
    try:
        response = requests.post(
            f"{BASE_URL}/labs",
            json=lab_data,
            headers=headers,
            timeout=10
        )
        
        print(f"\n   Status Code: {response.status_code}")
        print(f"   Response Headers: {dict(response.headers)}")
        
        try:
            response_data = response.json()
            print(f"   Response Body: {json.dumps(response_data, indent=2)}")
        except:
            print(f"   Response Body (texte): {response.text}")
        
        if response.status_code == 201:
            print("   ✅ Labo créé avec succès!")
            lab_id = response_data.get('id')
            print(f"   ID du labo créé: {lab_id}")
        elif response.status_code == 401:
            print("   ❌ Erreur 401: User-ID manquant ou invalide")
            print("   → Créez un utilisateur admin: POST /users/create-admin")
        elif response.status_code == 403:
            print("   ❌ Erreur 403: L'utilisateur n'a pas les droits admin")
            print(f"   → Vérifiez que l'utilisateur ID={ADMIN_USER_ID} a is_admin=True")
        else:
            print(f"   ❌ Erreur {response.status_code}")
            return False
            
    except Exception as e:
        print(f"   ❌ Erreur lors de la requête: {e}")
        import traceback
        traceback.print_exc()
        return False
    
    # 4. Vérifier que le labo apparaît dans la liste
    print("\n4️⃣ Vérification de la liste des labos...")
    try:
        response = requests.get(f"{BASE_URL}/labs", timeout=5)
        if response.status_code == 200:
            labs = response.json()
            print(f"   ✅ Liste récupérée: {len(labs)} labo(s)")
            for lab in labs:
                print(f"      - ID={lab['id']}: {lab['name']} ({lab['code']})")
            
            # Vérifier si notre labo de test est dans la liste
            test_lab = next((l for l in labs if l['code'] == 'TEST'), None)
            if test_lab:
                print(f"   ✅ Le labo de test est présent dans la liste!")
                return True
            else:
                print(f"   ⚠️ Le labo de test n'est PAS dans la liste")
                return False
        else:
            print(f"   ❌ Erreur {response.status_code} lors de la récupération")
            return False
    except Exception as e:
        print(f"   ❌ Erreur: {e}")
        return False

if __name__ == '__main__':
    success = test_create_lab()
    print("\n" + "="*60)
    if success:
        print("✅ TOUS LES TESTS SONT PASSÉS")
    else:
        print("❌ CERTAINS TESTS ONT ÉCHOUÉ")
        print("\nVérifiez les logs Flask pour plus de détails")
    print("="*60 + "\n")

