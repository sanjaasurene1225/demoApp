DemoApp

A modern web application built with React 19, TypeScript, and Vite.

🛠️ Tech Stack
React 19 – Building interactive user interfaces.
TypeScript – Static typing and improved code maintainability.
Vite – Fast development server and production build tool.
Tailwind CSS 4 – Utility-first CSS framework.
Dexie.js – IndexedDB wrapper for client-side database management.
Lucide React – Icon library.
Oxlint – JavaScript and TypeScript linting.
Oxfmt – Code formatting.
🚀 Getting Started
Prerequisites
Node.js
npm
Installation
Clone the repository:
bash
git clone YOUR_REPOSITORY_URL

Navigate to the project directory:
bash
cd demoapp

Install dependencies:
bash
npm install

Start the development server:
bash
npm run dev

📜 Available Scripts
Command Description
npm run dev Start the development server
npm run build Type-check and build for production
npm run preview Preview the production build
npm run lint Run Oxlint
npm run format Format files using Oxfmt
npm run format:check Check code formatting without modifying files
📁 Project Structure
text
src/
├── assets/ # Static assets
├── components/ # Reusable UI components
├── features/ # Feature-specific functionality
├── hooks/ # Custom React hooks
├── services/ # Application services
├── types/ # Shared TypeScript types
├── utils/ # Utility functions
├── App.tsx # Main application component
├── App.css # Application styles
├── index.css # Global styles
└── main.tsx # Application entry point

🏗️ Production Build

Create an optimized production build:

bash
npm run build

The generated files will be available in the dist/ directory.

🧹 Code Quality

This project uses:

Oxlint for code linting.
Oxfmt for consistent code formatting.
TypeScript for static type checking during production builds.

Run the following commands before committing changes:

bash
npm run lint
npm run format:check
npm run build

📄 License

This project is private and not currently intended for public distribution.
