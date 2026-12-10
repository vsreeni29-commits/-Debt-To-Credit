# Debt to Credit

A simple expense tracker that helps you stop depending on your credit card. You record what you spend and whether it came from your **own money** (debit card / bank / UPI) or **borrowed money** (credit card). The app shows how much of each month ran on credit, so you can push that number down to zero.

It works as a website and as an Android app (APK). Your data stays on your device: nothing is sent anywhere.

## What it does

- **First-time setup:** enter your monthly salary and payday, today's bank balance, your credit card limit and what you already owe on it.
- **Available balance:** the money in your bank right now, also called the ledger balance. Debit spending comes out of it and income goes into it.
- **Available credit:** your credit limit minus what you owe. Credit card spending comes out of it, and paying the card bill puts it back.
- **Transactions:** each one has a title, amount, date and time, category, and Debit or Credit. You can add, edit and delete them.
- **Filters:** search by title or note, then filter by debit/credit, type (expense, income, card bill), category, and period (this month, last month or your own dates).
- **Recurring payments:** set up EMIs, loans, rent, subscriptions and your salary once. Each is added to your transactions automatically on its date and time, monthly, weekly or yearly. For an EMI, enter how many payments are left and it stops after the last one. You can pause and resume them. If the app wasn't opened for a while, missed payments are caught up the next time you open it.
- **Safe to spend:** how much of your balance is left after the bank payments due before your next salary.
- **Own money vs borrowed:** a bar for the current month showing what share of your spending came from your own money, compared with last month. The goal is 100%.
- **Backup:** export everything to a file and import it on another phone or in the browser.

## Install the Android app

Every push to this repository builds the APK with GitHub Actions (**Actions → Android APK**).

- **From `main`:** a release is published on the **Releases** page. Download `DebtToCredit.apk` on your phone and open it. Android will ask you to allow installing apps from your browser or files app; allow it once.
- **From any other branch:** the APK is attached to the workflow run as `DebtToCredit-apk`, a zip file containing the APK.

### Keeping updates installable (recommended)

Android only installs an update over the existing app, keeping your data, if every APK is signed with the same key. Without one, each build gets a throwaway key. In that case, export a backup, uninstall the old app, install the new one, and import the backup.

To use a fixed key, create one once on a computer:

```bash
keytool -genkeypair -v -keystore release.keystore -alias debttocredit \
  -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.keystore > release.keystore.b64
```

Then add four repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | contents of `release.keystore.b64` |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password you chose |
| `ANDROID_KEY_ALIAS` | `debttocredit` |
| `ANDROID_KEY_PASSWORD` | the key password (same as the keystore password unless you set another) |

Keep `release.keystore` safe and never commit it. Once the secrets exist, the workflow builds a signed release APK.

## Use it as a website

Pushes to `main` deploy the web app to GitHub Pages (**Actions → Website**). Turn Pages on once under **Settings → Pages → Source: GitHub Actions**. The site is at `https://<your-username>.github.io/<repository>/`.

Data in the browser and data in the app are separate. Use **Settings → Export backup / Import backup** to move it between them.

## Development

Requires Node.js 24.

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests for all money calculations
npm run build      # production build into dist/
```

Android, with Android Studio or the Android SDK and JDK 21 installed:

```bash
npm run android:sync          # build the web app and copy it into android/
cd android && ./gradlew assembleDebug
```

### How it's built

- React + TypeScript + Vite. Plain CSS, with the Anek Latin variable font bundled so it works offline.
- Capacitor wraps the same web app as an Android app.
- All money is stored as whole paise (integer minor units), so totals never drift.
- Dates are stored as local `YYYY-MM-DDTHH:mm` strings, so an EMI due "on the 5th at 9am" never shifts with time zones.
- The logic lives in `src/lib` (balances, recurring payments, filters, backup validation) and is covered by unit tests.
