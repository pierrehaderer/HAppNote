# HAppNotes

Application mobile **React Native 0.86** — éditeur de notes **HAppNotes**, déployable sur **Android** et **iOS**.

## Prérequis

# Verification de la présence des outils
Composant	État
Node.js - OK — v24.13.1
npm - OK — 11.8.0
Java - résent — Java 25 (Oracle), mais JAVA_HOME non défini
Android Studio - Non détecté
Android SDK - Absent (%LOCALAPPDATA%\Android\Sdk introuvable)
ANDROID_HOME - Non défini
android/local.properties - Absent (c’est ce qui a provoqué l’erreur Gradle)

=> Actions
- Installer nodejs et npm (A documenter la prochaine fois)
- Installer java 17
- Configurer JAVA_HOME et PATH
- Installer android studio
- Executer une premiere fois android studio et creer un projet vide

- Dans android studio, installer android SDK
-- Menu File → Settings → Languages & Frameworks → Android SDK
-- Onglet SDK Platforms → cochez Show Package Details
--- Installez Android 16 (API 36) ou la plateforme correspondant au SDK 36
-- Onglet SDK Tools → cochez Show Package Details
--- Android SDK Build-Tools → version 36.0.0
--- Android SDK Command-line Tools (latest)
--- NDK (Side by side) → version 27.1.12297006
--- Android SDK Platform-Tools

- Dans android studio, Create device
-- Device (A droite de la fenetre android studio)
-- Model Pixel 7
-- API 36
-- Choisir une image dans la liste
-- Tester le lancement du device
-- Executer pour forcer le clavier virtuel :
     adb shell settings put secure show_ime_with_hard_keyboard 1
- Mise a jour des variables d'environnement
ANDROID_HOME=C:\Users\pierr\AppData\Local\Android\Sdk
PATH=%PATH%:%ANDROID_HOME%\platform-tools:%ANDROID_HOME%\emulator:%ANDROID_HOME%\cmdline-tools\latest\bin

# Initialiser le projet

### Génération du template React Native
cd "d:\projets_perso\happ"
npx @react-native-community/cli@latest init HApp --directory "d:\projets_perso\happ\HAppNote" --pm npm --skip-git-init --package-name com.happ.happnotes --title "HAppNotes"

### Dans le repertoire android creer le fichier 
local.properties : sdk.dir=C:\\Users\\pierr\\AppData\\Local\\Android\\Sdk

### Ajout d'une dependance dans "package.json" pour les tests :
 "devDependencies": {
   "@react-native/jest-preset": "0.86.0",
 }

### Réinstallation des dépendances et tests
npm install
npm test

### Dépendances natives ajoutées (npm)

Certaines fonctionnalités nécessitent des modules avec code natif (Android / iOS). Après leur installation, **reconstruire l'application** (`npm run android` ou `npm run ios`) — un simple rechargement Metro ne suffit pas.

#### Déjà présentes à l'initialisation du template

```sh
npm install react-native-safe-area-context
```

Gestion des zones sûres (encoches, barre de statut).

#### Sauvegarde de fichiers sur le téléphone

Module natif **`DocumentStorage`** (thread I/O dédié) :

- **Android** : `android/app/src/main/java/com/happ/happnotes/DocumentStorageModule.kt`
- **iOS** : `ios/HApp/DocumentStorage.swift`

Les notes sont enregistrées dans `Documents/HAppNotes/` (stockage public Android via MediaStore ; dossier Documents de l'app sur iOS, visible dans l'app Fichiers grâce à `UIFileSharingEnabled`).

#### Internationalisation (langue mémorisée)

```sh
npm install @react-native-async-storage/async-storage
```

Persistance du choix de langue entre les lancements de l'app.

#### Installation groupée (équivalent)

```sh
npm install react-native-safe-area-context @react-native-async-storage/async-storage
```

#### Reconstruction après ajout d'un module natif

**Android** (depuis la racine du projet) :

```sh
npm run android
```

**iOS** (macOS, depuis la racine du projet) :

```sh
cd ios
pod install
cd ..
npm run ios
```

### Commande de build Android
cd "d:\projets_perso\happ\HAppNote\android"
.\gradlew.bat assembleRelease

### Execution
Dans le repertoire android
npm install
npm run android

### Erreur a propos de l'emulator 
executer les commandes 
adb devices
adb -s emulator-5554 emu kill
adb kill-server
C:\Users\pierr\AppData\Local\Android\Sdk\emulator\emulator.exe @Pixel_7 -no-snapshot-load


### Modifications initiales 
App.tsx — Éditeur de notes plein écran avec menu, sauvegarde et configuration.
app.json — displayName : **HAppNotes**
package.json — Nom npm : **HAppNotes**, scripts build Android/iOS



## Produire les livrables

### Android — Publication Google Play Store

#### 1. Compte développeur Google Play

1. Créez un compte sur [Google Play Console](https://play.google.com/console) (frais unique d'environ 25 $).
2. Acceptez les conditions et complétez le profil développeur.

#### 2. Keystore de signature (obligatoire)

Le Play Store exige une signature release propre à votre application. **Conservez la keystore et les mots de passe en lieu sûr** : sans eux, vous ne pourrez plus publier de mises à jour.

```sh
# Génère android/app/happnotes-release.keystore (répondez aux questions interactives)
npm run android:generate-keystore
```

Puis configurez la signature :

```sh
copy android\keystore.properties.example android\keystore.properties
```

Éditez `android/keystore.properties` avec vos mots de passe réels.

#### 3. Versions de l'application

Dans `app.json` :

| Champ | Rôle |
|-------|------|
| `version` | Version affichée (ex. `1.0.0`) |
| `versionCode` | Entier **strictement croissant** à chaque envoi sur le Play Store |

À chaque nouvelle publication, incrémentez au minimum `versionCode` (ex. `1` → `2`).

#### 4. Générer le bundle AAB

Le Play Store n'accepte plus les APK pour les nouvelles apps ; il faut un **Android App Bundle** (`.aab`) :

```sh
npm run build:android:aab
```

> Après un changement d'`applicationId`, le script exécute `gradlew clean` automatiquement pour régénérer les fichiers autolinking (sinon `com.happ.helloworld.BuildConfig` peut rester en cache).

Fichier produit :

```
android/app/build/outputs/bundle/release/app-release.aab
```

Vérifiez que `android/keystore.properties` existe avant le build ; sinon le bundle sera signé avec la keystore de debug (rejeté par Google).

#### 5. Fiche Play Store (Play Console)

Dans [Play Console](https://play.google.com/console) → **Créer une application** :

1. **Identifiant de l'application** : `com.happ.happnotes` (défini dans `android/app/build.gradle`, **non modifiable** après création).
2. **Fiche Play Store** : titre (HAppNotes), description courte et longue, icône 512×512, captures d'écran (téléphone obligatoire).
3. **Classification du contenu** : questionnaire obligatoire.
4. **Public cible** : tranche d'âge, conformité aux règles pour enfants si applicable.
5. **Sécurité des données** : déclarez que les notes sont stockées localement sur l'appareil ; pas de collecte serveur.
6. **Politique de confidentialité** : URL requise si vous déclarez des données ; pour une app 100 % locale, une page simple (GitHub Pages, site perso) suffit souvent.

#### 6. Téléverser et publier

1. **Production** (ou **Tests internes** pour un essai rapide) → **Créer une version**.
2. Téléversez `app-release.aab`.
3. Renseignez les notes de version.
4. Soumettez pour examen (première revue : quelques heures à quelques jours).

#### 7. Checklist avant soumission

- [ ] `keystore.properties` configuré, keystore sauvegardée hors du dépôt git
- [ ] `versionCode` incrémenté
- [ ] `npm run build:android:aab` réussi
- [ ] Test sur un appareil réel ou émulateur avec l'APK release (`npm run build:android:apk`)
- [ ] Captures d'écran et descriptions prêtes
- [ ] Classification du contenu et sécurité des données complétées

### Android — APK (installation directe, hors Play Store)

```sh
npm run build:android:apk
```

L'APK release est généré ici :

```
android/app/build/outputs/apk/release/app-release.apk
```

### iOS — Archive (App Store / TestFlight)

Sur macOS, après `pod install` :

```sh
npm run build:ios
```

Puis exportez l'archive depuis Xcode (**Product → Archive**) ou avec `xcodebuild -exportArchive`. L'archive est créée dans `ios/build/HApp.xcarchive`.
