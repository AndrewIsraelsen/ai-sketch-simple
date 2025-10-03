# 🎨 AI Sketch Studio

A simple, powerful AI-powered drawing app - **no backend, no database, no deployment complexity!**

## ✨ Features

- 🎨 **8 Drawing Tools**: Brush, Eraser, Rectangle, Circle, Line, Text, Fill, Eyedropper
- 📚 **Layers System**: Multiple layers with visibility and opacity controls
- ↶↷ **Undo/Redo**: 50-step history
- 🎨 **12 AI Effects**: Pixelate, Mirror, Invert, Kaleidoscope, Edge Detection, Neon Glow, Wave, Oil Paint, Emboss, Mosaic, Motion Blur, Chromatic Aberration
- 🎬 **Animation Timeline**: Create frame-by-frame animations
- 💾 **LocalStorage Save**: Projects saved in your browser
- 📱 **Mobile Friendly**: Touch support included
- 🚀 **Zero Dependencies**: Pure HTML, CSS, JavaScript

## 🚀 Deploy to Vercel (1 Click!)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/ai-sketch-simple)

### Steps:
1. Push this folder to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your repository
4. Click "Deploy"
5. Done! ✅

**No environment variables needed. No database setup. Nothing!**

## 💻 Run Locally

Just open `index.html` in your browser. That's it!

Or use a simple server:
```bash
python -m http.server 8000
# Visit http://localhost:8000
```

## 📦 What's Included

- `index.html` - The app interface
- `app.js` - All functionality (drawing, AI effects, storage)
- `vercel.json` - Vercel deployment config
- `README.md` - This file

## 💾 How Projects are Saved

Projects are saved to your browser's localStorage. This means:
- ✅ No account needed
- ✅ Works offline
- ✅ Instant save/load
- ⚠️ Clearing browser data will delete projects
- ⚠️ Projects are per-browser (not synced)

To backup projects, use the "Export PNG" feature.

## 🎨 AI Effects Explained

All effects run client-side using Canvas API image processing:

- **Pixelate**: Reduces resolution for retro look
- **Mirror**: Horizontal symmetry effect
- **Invert**: Flips all colors
- **Kaleidoscope**: Radial symmetry pattern
- **Edge Detection**: Sobel operator for outlines
- **Neon Glow**: Enhances bright colors
- **Wave**: Sinusoidal distortion
- **Oil Paint**: Kuwahara filter approximation
- **Emboss**: Creates 3D raised effect
- **Mosaic**: Tile-based averaging
- **Motion Blur**: Directional blur
- **Chromatic**: RGB channel offset

## 📱 Browser Compatibility

Works on all modern browsers:
- Chrome/Edge (recommended)
- Firefox
- Safari
- Mobile browsers

## 🤝 Contributing

Feel free to fork and enhance!

## 📄 License

MIT

## 👨‍💻 Author

Andrew Earl Israelsen
