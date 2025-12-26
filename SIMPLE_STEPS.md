# Simple Steps to Run Your App

## Code is Ready!
All the code updates are done. Now you just need to run 3 simple commands.

---

## Step 1: Open Terminal

1. Press `Command + Space` (⌘ + Space)
2. Type: `terminal`
3. Press Enter

You'll see a window with white or black text on a dark/light background. That's Terminal!

---

## Step 2: Go to Your App Folder

Copy this command and paste it into Terminal, then press Enter:

```bash
cd "/Users/jakegriffith/Desktop/Play Organizer"
```

**What it does:** Takes you to your app folder.

---

## Step 3: Install the App Requirements

Copy this command and paste it into Terminal, then press Enter:

```bash
npm install
```

**What it does:** Downloads and installs everything your app needs to run.  
**How long:** About 1-2 minutes. You'll see lots of text scrolling - that's normal!  
**When it's done:** You'll see your username again and can type new commands.

---

## Step 4: Set Up Your Icon

Copy this command and paste it into Terminal, then press Enter:

```bash
mkdir -p build && cp "Play App logo.png" build/icon.png
```

**What it does:** Puts your icon in the right place.  
**How long:** Instant!

---

## Step 5: Run Your Desktop App!

Copy this command and paste it into Terminal, then press Enter:

```bash
npm run electron:dev
```

**What it does:** Launches your app as a desktop application!  
**What you'll see:** Your Play Organizer app will open in a new window with your icon!

**To close the app:** Just close the window like any other Mac app.  
**To stop the terminal process:** Press `Control + C` in Terminal.

---

## Optional: Build a Distributable Version

If you want to create a `.dmg` file to share with friends:

```bash
npm run electron:build
```

This creates a file in the `release` folder that anyone can install!

---

## Need Help?

- **If a command doesn't work:** Copy the error message and show me!
- **If you get stuck:** Just tell me where you are and I'll help!

Remember: Just copy, paste, press Enter, and wait. That's it!
