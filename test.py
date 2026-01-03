import requests
import certifi # <--- AJOUT 1: Importer la bibliothèque

# --- ACTION CRITIQUE : VEUILLEZ SUPPRIMER ET REMPLACER CETTE CLÉ ---
# Cette clé a été partagée publiquement.
API_KEY = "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" 
API_URL = "https://api.groq.com/openai/v1/models"

headers = {
    "Authorization": f"Bearer {API_KEY}"
}

try:
    # --- AJOUT 2: Utiliser le paramètre 'verify' ---
    # On indique à requests d'utiliser le chemin vers le bundle de certificats de certifi
    response = requests.get(API_URL, headers=headers, verify=certifi.where())

    if response.status_code == 200:
        models = response.json().get("data", [])
        print("Modèles Groq disponibles :")
        for model in models:
            print("-", model.get("id"))
    else:
        print("Erreur :", response.status_code, response.text)

except requests.exceptions.RequestException as e:
    print(f"!! Une erreur de connexion est survenue : {e}")
    print("Cela est souvent dû à un pare-feu ou un logiciel antivirus qui intercepte le trafic SSL.")
    print("Vérifiez votre logiciel de sécurité ou essayez un autre réseau.")