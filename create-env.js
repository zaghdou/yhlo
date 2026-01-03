// Script pour créer le fichier .env.local
const fs = require('fs');
const path = require('path');

const envContent = `# Configuration API Backend Flask
# URL du serveur Flask backend
NEXT_PUBLIC_API_URL=http://localhost:5000

# User-ID par défaut pour l'authentification backend
# Correspond au compte template admin@materialize.com (ID: 1)
NEXT_PUBLIC_ADMIN_USER_ID=1

# Mode de développement
NODE_ENV=development
`;

const envPath = path.join(__dirname, '.env.local');

try {
  if (fs.existsSync(envPath)) {
    console.log('✅ Le fichier .env.local existe déjà');
    const existingContent = fs.readFileSync(envPath, 'utf8');
    console.log('📄 Contenu actuel:');
    console.log(existingContent);
  } else {
    fs.writeFileSync(envPath, envContent);
    console.log('✅ Fichier .env.local créé avec succès!');
    console.log('📄 Contenu:');
    console.log(envContent);
  }
  console.log('\n⚠️  IMPORTANT: Redémarrez le serveur Next.js (npm run dev) pour que les changements prennent effet!');
} catch (error) {
  console.error('❌ Erreur lors de la création du fichier .env.local:', error);
  process.exit(1);
}
