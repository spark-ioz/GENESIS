# Turn on accounts (Firebase), step by step

GENESIS works without this (guest mode). Do these steps once to add login, saved projects and saved 3D models. Everything stays on the free Spark plan; no card needed.

1. Go to https://console.firebase.google.com and sign in with a Google account.
2. **Create a project** (name it genesis). You can switch Google Analytics off.
3. In the project, open **Build → Authentication → Get started**.
   - Under **Sign-in method** turn on **Google** (pick a support email) and **Email/Password**.
   - Under **Settings → Authorized domains** click **Add domain** and add your Render address, for example `genesis-xxxx.onrender.com`. (`localhost` is already there.)
4. Open **Build → Firestore Database → Create database**. Choose **Production mode** and a region close to you (for India, `asia-south1`).
5. In Firestore open the **Rules** tab, paste the contents of `firestore.rules` from this repo, and press **Publish**. These rules let each person read and write only their own data.
6. Open **Project settings** (gear icon) → **General** → **Your apps** → click the **Web** icon `</>` → register an app (name it genesis web; no hosting). Firebase shows a `firebaseConfig` block.
7. In Render open your `genesis` service → **Environment** → add these four variables using the values from that block:

   | Render variable | firebaseConfig value |
   |---|---|
   | `FIREBASE_API_KEY` | `apiKey` |
   | `FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `FIREBASE_PROJECT_ID` | `projectId` |
   | `FIREBASE_APP_ID` | `appId` |

   Save. Render restarts the service. A **Sign in** button now appears in the sidebar.

## Notes
- These four values are public identifiers, not secrets. Security comes from the Firestore rules in step 5, so do not skip that step.
- The **ADMIN_KEY** and any service-account JSON file must never be put in the repo. This app does not need a service account.
- 3D models are stored in Firestore in small pieces (about 700 KB each), up to 5 MB per model. The free quota is 1 GiB of storage, 50k reads and 20k writes per day.
- Locally, put the same four values in `backend/.env`.
