"""
Script pour ajouter CORS à votre backend Flask
Copiez ce code dans votre app.py Flask
"""

# Ajoutez ces imports en haut de votre app.py
from flask_cors import CORS

# Après avoir créé l'app Flask, ajoutez:
# app = Flask(__name__)
# CORS(app)  # <-- Ajoutez cette ligne

# OU pour un contrôle plus fin (recommandé pour la production):
# CORS(app, origins=["http://localhost:3000", "http://localhost:3001"])

# Installation de Flask-CORS:
# pip install flask-cors

