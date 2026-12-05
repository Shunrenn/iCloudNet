# iCloudNet — Wireshark: Packet Analysis (INTE 401)

iCloudNet is an offline-capable Progressive Web Application (PWA) for **Wireshark: Packet Analysis** (`INTE 401 — Information Assurance and Security 2`, PUP College of Computer and Information Sciences). Capture network traffic, identify common protocols, and apply basic display filters.

## Features

- **Interactive Lesson**: 8 structured sections covering packet analysis basics, the Wireshark interface, the menu bar, the main toolbar and display filter bar, the Packet Details pane, TCP flags and HTTP status codes with an interactive sample packet layer explorer (`packetLayers`), display filters, and key takeaways.
- **Quiz Challenge**: 10 targeted questions with instant multi-sensory feedback, full explanations, keyboard navigation shortcuts, progress persistence across sessions, and post-quiz question review.
- **Lab Guide**: Sequential 5-module practical HTTP packet capture and analysis lab walkthrough with copyable commands, Rules & Ethics guidelines, and Your Activity assessment guide.
- **Completion Certificate**: Generates a verifiable high-resolution certificate on HTML5 Canvas once all requirements (all lesson sections, all lab steps, quiz score >= 6/10) are achieved.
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

- `ws_progress`: Tracks completed lesson section IDs (`lessonDone`), last visited section (`lastSection`), completed lab step IDs (`labDone`), and high score (`quizBest`).
- `ws_quiz_guide_seen`: Tracks whether the first-time quiz orientation modal has been dismissed.
- `ws_quiz_state`: Tracks in-progress quiz attempts (`attempt`) and the most recently completed attempt results (`last`) for per-question review and score breakdown.
- `ws_ui`: Stores local UI layout preferences.
