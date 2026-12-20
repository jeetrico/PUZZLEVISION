# PUZZLEVISION
**Developed by JEET BANERJEE | JEETRICO**

Turn your face or any photo into a playable, gesture-controlled tile puzzle. An original browser game using HTML, CSS, JavaScript, Canvas, Web Audio and MediaPipe Hand Landmarker.

## Local execution (Windows / VS Code)
1. Extract the ZIP. Open the PUZZLEVISION folder in VS Code.
2. In the terminal, run:
   ```powershell
   python -m http.server 8000
   ```
   If Python is installed via the Windows launcher, use `py -m http.server 8000`.
3. Open http://localhost:8000 in Chrome or Edge.
4. Click Enable camera and Allow the permission request. Hand tracking downloads its model on first use. Click Capture photo to start the countdown.

Alternatively, double-click start.bat on Windows (requires Python). The Live Server extension for VS Code also works. Do not use ordinary non-HTTPS LAN URLs for webcam access.

## Play
- Start immediately with the built-in demo artwork, or upload a JPEG/PNG, or take a mirrored webcam portrait.
- Hover your thumb and index finger over a tile, pinch to pick it up, move to another tile, open your fingers to swap.
- Adjust pinch sensitivity if necessary. Keep your hand visible in good lighting. Use one hand at a time; either hand works.
- Mouse/touch: drag any tile onto another, or tap/click two tiles. Keyboard: focus a tile using Tab and press Enter or Space, then select the destination.
- Choose 3×3, 4×4, 5×5 or 6×6; shuffle for a new challenge.
- Hold Reference to temporarily reveal the original image. Correct tiles have a mint border.
- Timer starts on the first successful swap. Personal bests are tracked by difficulty in this browser.
- Complete a puzzle to see the celebration, earn a downloadable PNG certificate and save the finished photo locally. Click a gallery card to regenerate its certificate.
- Toggle sound, skeleton overlay, camera, or fullscreen. Stop the camera whenever you want.

## GitHub Pages
No build step or package manager is necessary.
1. Create a new public repository named `puzzlevision` under your GitHub account (for example, `jeetrico`).
2. Upload the contents of the PUZZLEVISION folder into the repository root (not the ZIP itself). Commit to main.
3. In repository Settings → Pages, select **Deploy from a branch**, **main**, **/(root)** and Save.
4. Once GitHub deploys it, open your Pages URL. For the example account/repository it would be https://jeetrico.github.io/puzzlevision/ (not deployed by this package).

Alternatively, from the extracted folder:
```bash
git init
git add .
git commit -m "Launch PUZZLEVISION"
git branch -M main
git remote add origin https://github.com/jeetrico/puzzlevision.git
git push -u origin main
```
Create the repository before running these commands. If you created a README on GitHub, clone first and copy files into the clone instead.

## File guide
- index.html: interface
- style.css: responsive futuristic styling
- app.js: original puzzle mechanics, webcam, hand tracking, Canvas, gallery and certificates
- start.bat: Windows local launcher
- .nojekyll: static GitHub Pages support

## Requirements and privacy
- A modern browser (Chrome/Edge desktop recommended for initial testing), webcam and permission, HTTPS or localhost. Safari/iOS support depends on the browser's media and WebAssembly capabilities. Mouse/touch and upload have no webcam requirement.
- The MediaPipe Tasks Vision 0.10.21 JavaScript bundle, WebAssembly files and Hand Landmarker model are downloaded from jsDelivr and Google storage on first hand-tracking use. Internet access to those hosts is required; the demo and uploads are otherwise self-contained.
- The game does not upload camera frames or user images. Photos of completed challenges, names, and best times are stored locally in browser storage, not on a server. Clearing browser data removes them. Use Clear in the gallery to remove saved portraits, especially on shared devices.
- Gallery stores up to eight recent results, bounded further by browser storage quota. Fullscreen availability and frame rate vary by device. The FPS indicator measures UI animation frames, not inference throughput.

## Troubleshooting
- Camera denied: reset camera permissions in the browser, then reload.
- Model unavailable: check internet and CDN access; toggle hand tracking off and on to retry. Mouse/touch remain usable.
- Pinch misses: move your hand into the camera frame, adjust sensitivity and release clearly over the target; move slower if your CPU struggles.
- Camera busy: close OBS, Camo, video meetings or other camera programs and retry.
- GitHub Pages 404: check branch, root folder and deployment status.

## Technical references
- MediaPipe Hand Landmarker: https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

The source is independently written for this project. The demo landscape is generated in JavaScript. MediaPipe is a third-party dependency; retain applicable third-party license terms if redistributing its files. This package loads those files from their public distribution endpoints.
