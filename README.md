# Discord Friends Tierlist Maker

Application web locale (100 % côté client, privée) façon **TierMaker** avec thème Discord pour classer ses amis Discord et exporter la tierlist en image PNG haute résolution.

## Lancer l'application en local

```bash
npm install
npm run dev
```

## Méthodes d'import des amis (100 % sécurisées, sans token)

1. **Discord Web (Instantané)** : ouvre `discord.com/channels/@me` → *Amis → Tous*, exécute le script fourni dans la console DevTools (`F12`) qui lit uniquement le DOM visible (noms + avatars), puis colle le JSON dans l'application.
2. **Pack de données officiel Discord (RGPD)** : dépose ton fichier `account/user.json` ou directement ton archive `.zip` complète dans la modale d'import.
3. **Ajout manuel / Images multiples / Mode Démo** : ajoute des amis à la main, importe un dossier d'images ou charge la liste de démo en 1 clic.

## Scripts utiles

- `npm run dev` — serveur de développement Vite
- `npm run test` — lance les tests unitaires Vitest
- `npm run build` — vérifie TypeScript et compile pour la production
