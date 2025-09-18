

# ProctorVision

ProctorVision is a Firebase-powered web application designed for secure proctoring and exam monitoring. This guide will walk you through setup, installation, and deployment.

---

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/proctorvision.git
cd proctorvision
```

### 2. Install Dependencies

Make sure you have **Node.js** and **Firebase CLI** installed.

Install Firebase CLI (if not installed):

```bash
npm install -g firebase-tools
```

Install project dependencies:

```bash
npm install
```

---

## ⚙️ Firebase Configuration

### 1. Get Firebase Config

* Go to [Firebase Console](https://console.firebase.google.com/)
* Create a new project: **ProctorVision**
* Navigate to **Project Settings → General**
* Under **Your Apps**, register a **Web App**
* Copy the configuration object
* Replace the contents of:

  ```js
  src/js/firebase-config.js
  ```

### 2. Enable Authentication

* Go to **Authentication → Sign-in method**
* Enable **Email/Password** (and **Google** if needed)
* Add authorized domains:

  * `localhost`
  * your production domain

### 3. Setup Firestore Database

* Go to **Firestore Database**
* Create database in **Production mode**
* Import security rules from:

  ```
  firestore-rules/firestore.rules
  ```

### 4. Setup Storage

* Go to **Storage**
* Get started with **default rules**
* Import rules from:

  ```
  storage-rules/storage.rules
  ```

---

## 🚀 Usage

### Local Development

Option 1 – Use Firebase Hosting Emulator:

```bash
firebase serve --only hosting
```

Option 2 – Use Live Server:

```bash
npx live-server public/
```

### Production Deployment

Deploy the entire project:

```bash
firebase deploy
```

Deploy specific services:

```bash
firebase deploy --only hosting
firebase deploy --only firestore:rules
firebase deploy --only functions
```

---

## 📂 Project Structure

```
proctorvision/
├── public/                  # Static files (HTML, CSS, JS)
├── src/js/firebase-config.js # Firebase config
├── firestore-rules/          # Firestore security rules
├── storage-rules/            # Storage security rules
├── functions/                # Firebase Cloud Functions (if used)
└── README.md                 # Project documentation
```

---

## 🛠 Requirements

* [Node.js](https://nodejs.org/) (v14 or later)
* [Firebase CLI](https://firebase.google.com/docs/cli)
* A Firebase project set up with Authentication, Firestore, and Storage
