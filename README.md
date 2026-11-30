# iCloudNet — Virtual Networking Interactive Module

iCloudNet is an offline-capable Progressive Web Application (PWA) designed for interactive learning of modern virtual networking concepts, hypervisor traffic modes, network overlay protocols (VXLAN, GENEVE), virtual switches, and Software-Defined Networking (SDN).

## Features

- **Interactive Lesson**: 8 structured sections covering packet flow, encapsulation, and an interactive hypervisor traffic-mode topology simulation (Bridged, NAT, Host-Only, Internal, Overlay). Sections auto-complete with reading progress.
- **Quiz Challenge**: 10 targeted questions with instant multi-sensory feedback, full explanations, keyboard navigation shortcuts, progress persistence across sessions, and post-quiz question review.
- **Lab Guide**: Sequential 3-step practical lab walkthrough (including VXLAN capture and packet inspection) with copyable commands, horizontally scrollable code blocks, and step prerequisites.
- **Completion Certificate**: Generates a verifiable high-resolution certificate on HTML5 Canvas once all requirements (8/8 lessons, 3/3 lab steps, quiz score >= 6/10) are achieved.
- **Offline PWA**: Full service-worker precaching, self-hosted typography (Montserrat), and installable desktop/mobile experience.

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Installation & Development

```bash
# Install dependencies
npm install

# Start local development server
npm run dev
```

### Production Build & Preview

```bash
# Build for production with service worker precaching
npm run build

# Preview the production build locally
npm run preview
```

## Local Storage Persistence

All course progress and configuration are stored entirely client-side on the device:

- `vn_progress`: Tracks completed lesson section IDs (`lessonDone`), last visited section (`lastSection`), completed lab step IDs (`labDone`), and high score (`quizBest`).
- `vn_quiz_guide_seen`: Tracks whether the first-time quiz orientation modal has been dismissed.
- `vn_quiz_state`: Tracks in-progress quiz attempts (`attempt`) and the most recently completed attempt results (`last`) for per-question review and score breakdown.
- `vn_ui`: Stores local UI layout preferences.
