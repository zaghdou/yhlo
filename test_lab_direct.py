#!/usr/bin/env python3
"""
Script de test direct pour vérifier la création et la récupération de labos
"""

import requests
import json
import sys

BASE_URL = 'http://localhost:5000'
ADMIN_USER_ID = '1'

def test_create_lab():
    """Test de création d'un labo"""
    print("\n" + "="*60)
    print("TEST 1: Création d'un labo")
    print("="*60)
    
    payload = {
        'name': 'Labo Test',
        'code': 'TEST001',
        'day': 'Lundi',
        'date': '2025-12-15'
    }
    
    headers = {
        'Content-Type': 'application/json',
        'User-ID': ADMIN_USER_ID
    }
    
    print(f"URL: {BASE_URL}/labs")
    print(f"Method: POST")
    print(f"Headers: {headers}")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(
            f'{BASE_URL}/labs',
            json=payload,
            headers=headers,
            timeout=10
        )
        
        print(f"\nStatus Code: {response.status_code}")
        print(f"Response Headers: {dict(response.headers)}")
        print(f"Response Body: {json.dumps(response.json(), indent=2)}")
        
        if response.status_code in [200, 201]:
            print("\n✅ Création réussie!")
            return True
        else:
            print(f"\n❌ Échec de la création: {response.status_code}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("\n❌ ERREUR: Impossible de se connecter au serveur Flask")
        print("   Vérifiez que le serveur est démarré: python app.py")
        return False
    except Exception as e:
        print(f"\n❌ ERREUR: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

def test_get_labs():
    """Test de récupération des labos"""
    print("\n" + "="*60)
    print("TEST 2: Récupération de la liste des labos")
    print("="*60)
    
    print(f"URL: {BASE_URL}/labs")
    print(f"Method: GET")
    
    try:
        response = requests.get(
            f'{BASE_URL}/labs',
            timeout=10
        )
        
        print(f"\nStatus Code: {response.status_code}")
        print(f"Response Body: {json.dumps(response.json(), indent=2)}")
        
        labs = response.json()
        print(f"\nNombre de labos: {len(labs)}")
        
        if len(labs) > 0:
            print("\n✅ Labos trouvés!")
            for lab in labs:
                print(f"   - ID={lab.get('id')}: {lab.get('name')} ({lab.get('code')})")
            return True
        else:
            print("\n⚠️ Aucun labo trouvé")
            return False
            
    except requests.exceptions.ConnectionError:
        print("\n❌ ERREUR: Impossible de se connecter au serveur Flask")
        return False
    except Exception as e:
        print(f"\n❌ ERREUR: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

def test_health():
    """Test du endpoint de santé"""
    print("\n" + "="*60)
    print("TEST 0: Vérification de la santé du serveur")
    print("="*60)
    
    try:
        response = requests.get(f'{BASE_URL}/health', timeout=5)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        
        if response.status_code == 200:
            print("\n✅ Serveur accessible")
            return True
        else:
            print("\n❌ Serveur ne répond pas correctement")
            return False
    except requests.exceptions.ConnectionError:
        print("\n❌ ERREUR: Impossible de se connecter au serveur Flask")
        print("   Démarrez le serveur avec: python app.py")
        return False
    except Exception as e:
        print(f"\n❌ ERREUR: {str(e)}")
        return False

if __name__ == '__main__':
    print("\n" + "="*60)
    print("SCRIPT DE TEST - CRÉATION ET RÉCUPÉRATION DE LABOS")
    print("="*60)
    
    # Test 0: Vérifier que le serveur est accessible
    if not test_health():
        print("\n❌ Le serveur n'est pas accessible. Arrêt des tests.")
        sys.exit(1)
    
    # Test 1: Créer un labo
    create_success = test_create_lab()
    
    # Attendre un peu
    import time
    print("\n⏳ Attente de 1 seconde...")
    time.sleep(1)
    
    # Test 2: Récupérer les labos
    get_success = test_get_labs()
    
    # Résumé
    print("\n" + "="*60)
    print("RÉSUMÉ DES TESTS")
    print("="*60)
    print(f"Création: {'✅ Réussi' if create_success else '❌ Échoué'}")
    print(f"Récupération: {'✅ Réussi' if get_success else '❌ Échoué'}")
    
    if create_success and get_success:
        print("\n✅ Tous les tests sont passés!")
    else:
        print("\n❌ Certains tests ont échoué. Vérifiez les logs ci-dessus.")











