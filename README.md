# Productivity Tracker - GNOME Shell Extension

A beautiful, theme-aware GNOME Shell extension for tracking daily productivity through task logging with sanity levels and scores.

## ✨ Features

- **7-Day Panel Indicator**: Visual representation of the last 7 days in the top panel with perfect square boxes
- **Monthly Calendar View**: Color-coded calendar showing productivity metrics for each day
- **Task Management**: Add, view, and delete tasks with sanity levels and scores
- **Quick Input**: Use buttons or keyboard for fast task entry
- **Theme-Aware Design**: Seamlessly adapts to both light and dark GNOME themes
- **Visual Feedback**: Hover states and color-coded badges throughout
- **Metric Calculation**: Automatic daily productivity score calculation

## 🎨 UI/UX Highlights

- **Professional Design**: Inspired by TaskMan extension design philosophy
- **Color-Coded Sanity Levels**:
  - 😊 Good (Green badge)
  - 😞 Bad (Red badge)
  - 😐 Neutral (Orange badge)
- **Star Ratings**: Visual score display (★1-5)
- **Delete Functionality**: Remove tasks with hover-reveal ✕ button
- **Clear Step Indicators**: Know exactly what to enter at each step
- **Quick Action Buttons**: Click buttons instead of typing numbers
- **Empty States**: Friendly messages when no tasks exist

## 📦 Installation

```bash
cd /home/heisenberg/productivity-tracker
./install.sh
```

Then restart GNOME Shell:
- **X11**: Press `Alt+F2`, type `r`, press `Enter`
- **Wayland**: Log out and log back in

## 🚀 Usage

### Adding a Task

**Method 1: Keyboard (Fast)**
1. Click the extension icon in the top panel
2. Type task title and press Enter
3. Type sanity level (1=Good, 2=Bad, 3=Neutral) and press Enter
4. Type score (1-5) and press Enter

**Method 2: Mouse (Visual)**
1. Click the extension icon in the top panel
2. Type task title and press Enter
3. Click a sanity button: [😊 Good] [😞 Bad] [😐 Neutral]
4. Click a score button: [1] [2] [3] [4] [5]

### Deleting a Task

Hover over a task and click the ✕ button that appears.

### Understanding the Metric

- **Sanity Levels**:
  - Good (1): Adds to your productivity score
  - Bad (2): Subtracts from your productivity score
  - Neutral (3): Doesn't affect the score
- **Score**: 1-5 rating of task impact
- **Daily Metric**: Average of (sanity-weighted scores)
- **Range**: -5.0 (worst) to +5.0 (best)
- **Color Mapping**: Red (negative) → Yellow → Green (positive)

## 💾 Data Storage

Tasks are stored in: `~/.local/share/ProductivityTracker/data.json`

## 🎯 Design Philosophy

This extension follows professional GNOME design patterns:
- Theme-aware colors using `inherit` and `rgba()`
- Consistent spacing (4-8px system)
- Visual hierarchy with separators
- Hover states on all interactive elements
- Color coding for semantic meaning
- Rounded corners (3-6px)
- Professional typography scale

## 📚 Documentation

- **DEVELOPMENT_LOG.md**: Full project context and implementation details (for context preservation)
- **REDESIGN_SUMMARY.md**: Complete redesign overview and improvements
- **BEFORE_AFTER.md**: Visual comparison of old vs new design

## 🔧 Requirements

- GNOME Shell 45+
- ESM imports support

## 📄 License

MIT License
