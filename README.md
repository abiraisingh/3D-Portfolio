# 🌿 Abirai Singh — 3D Portfolio

An interactive portfolio built with React, TypeScript, Vite, and Three.js. Explore projects, skills, experience, education, and live GitHub activity through a playful 3D interface.

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-3D-black?logo=threedotjs&logoColor=white" />
</p>

## ✨ Features

- 🪴 **3D home scene** — animated character and study setup with a line-by-line introduction.
- 🎛️ **Intro controls** — replay or skip the intro, adjust the desk lamp, and show or hide the desktop dock. Press `R` to replay and `H` to toggle the dock.
- 📄 **Resume and social links** — view or download the resume, or open GitHub, LinkedIn, and email.
- 🎓 **Portfolio sections** — explore education, experience, skills, and projects, with interactive skill and project controls.
- 📊 **Live GitHub dashboard** — profile stats, contribution activity, streaks, and top languages, with username switching and refresh controls.
- ✉️ **Contact form** — send a message through EmailJS or use the direct contact links.
- 🌗 **Theme and motion preferences** — light and dark themes; animated reveals respect reduced-motion settings.
- 📱 **Responsive layout** — adapts to mobile and desktop screens.

## 🚀 Run locally

Requires Node.js.

```sh
npm install
npm run dev
```

## 🧰 Build and preview

```sh
npm run lint
npm run build
npm run preview
```

## 📁 Project structure

```text
src/
├── components/   # Education, experience, skills, projects, GitHub, and contact pages
├── data/         # Portfolio content
├── lib/          # Theme and GitHub data helpers
└── three/        # 3D scenes and scene-building utilities
public/           # Static assets, including the resume PDF
```

