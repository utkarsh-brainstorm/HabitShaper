# HabitShaper (Productivity Tracker) — Superseded by Unified TaskShaper Extension

> **Important Notice**: **HabitShaper** and **TaskMan** have been combined, redesigned, and upgraded into a single unified GNOME Shell extension + native Android app: **[TaskShaper](https://github.com/utkarsh-brainstorm/TaskShaper)**.

---

## 🚀 Upgrade to Unified TaskShaper

Why switch to **[TaskShaper](https://github.com/utkarsh-brainstorm/TaskShaper)**?
- **Both Extensions in One**: Unifies HabitShaper (7-Day Panel Indicator, Streaks with skip-recovery, Sanity-weighted scoring) and TaskMan (Calendar Task Heat Map & Timed Reminders) into a single sleek extension.
- **Decentralized Zero-Server Wi-Fi Sync with Android**: Directly synchronizes your SQLite database (`tasks`, `reminders`, `productivity_entries`, `streaks`, `streak_history`) between your GNOME desktop and the TaskShaper Android app using 2048-bit Diffie-Hellman pairing + ChaCha20-Poly1305 encryption — with no central server.
- **Upgraded UX & Parity**: Includes Bad / Neutral / Good selector layout, protected habit & streak deletion in Preferences, soft neutral colors matching Android, and task categories.
- **Automatic Zero-Loss Migration**: On first launch, TaskShaper automatically imports your existing `~/.local/share/ProductivityTracker/{data.json,streaks.json}` into the new SQLite database.

### Quick Install
```bash
# Disable legacy extension (optional)
gnome-extensions disable productivity-tracker@heisenberg.local || true

# Install unified TaskShaper extension
git clone https://github.com/utkarsh-brainstorm/TaskShaper.git
cd TaskShaper/gnome-extension
./install.sh
```

Then restart GNOME Shell (`Alt+F2` → `r` → `Enter` on X11, or log out/in on Wayland).

---

*This repository remains available as an archive of the original standalone HabitShaper extension. All active development and Android synchronization features now live at **[utkarsh-brainstorm/TaskShaper](https://github.com/utkarsh-brainstorm/TaskShaper)**.*
