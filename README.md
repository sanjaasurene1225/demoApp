# Photo Capture & Upload

A web application that allows users to upload an image from their device or capture a photo using their camera.

Built with **React 19, TypeScript, and Vite**.

## ✨ Features

- Resizes photos in the browser.
- Creates small thumbnails, Clicking a thumbnail opens the full-size photo.
- Shows the original and compressed file sizes.
- Store images locally using IndexedDB.
- Saves photos in a queue

## 🛠️ Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- Dexie.js
- i18next
- react-i18next
- Lucide React
- Oxlint
- Oxfmt

## 📁 Project Structure

```text
src/
├── assets/         # Static assets
├── components/     # Reusable UI components
├── contexts/       # Global state management and React context providers
├── db/             # Database configuration and operations
├── locales/        # Translation files for supported languages
├── services/       # Application services and business logic
├── types/          # TypeScript interfaces and type definitions
├── App.tsx         # Main application component
├── i18n.ts         # Internationalization configuration and language initialization
├── index.css       # Global styles
└── main.tsx        # Application entry point
```

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm

### Installation

1. Clone the repository:

   ```bash
   git clone YOUR_REPOSITORY_URL
   ```

2. Navigate to the project directory:

   ```bash
   cd demoApp
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

## 📜 Available Scripts

| Command                | Description                         |
| ---------------------- | ----------------------------------- |
| `npm run dev`          | Start development server            |
| `npm run build`        | Type-check and build for production |
| `npm run preview`      | Preview production build            |
| `npm run lint`         | Run Oxlint                          |
| `npm run format`       | Format code using Oxfmt             |
| `npm run format:check` | Check code formatting               |

## 🏗️ Production Build

Build the application for production:

```bash
npm run build
```

The generated files will be available in the `dist/` directory.

## 🧹 Code Quality

Run these commands before committing changes:

```bash
npm run lint
npm run format:check
npm run build
```

## 🌐 Deployment server for testing

[**Click here →**](https://demoapp.sanjaasuren-e1225.workers.dev)
