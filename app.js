// Canvas setup
const drawCanvas = document.getElementById('drawCanvas');
const aiCanvas = document.getElementById('aiCanvas');
const drawCtx = drawCanvas.getContext('2d');
const aiCtx = aiCanvas.getContext('2d');

// State management
let currentTool = 'brush';
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let currentColor = '#000000';
let currentSize = 5;
let currentOpacity = 100;
let history = [];
let historyStep = -1;
let layers = [{id: 1, name: 'Layer 1', canvas: document.createElement('canvas'), visible: true, opacity: 100}];
let currentLayer = 0;
let frames = [];
let currentFrame = 0;
let animationInterval = null;

// Initialize
function init() {
    layers[0].canvas.width = drawCanvas.width;
    layers[0].canvas.height = drawCanvas.height;
    const ctx = layers[0].canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, layers[0].canvas.width, layers[0].canvas.height);

    drawCtx.fillStyle = 'white';
    drawCtx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
    aiCtx.fillStyle = 'white';
    aiCtx.fillRect(0, 0, aiCanvas.width, aiCanvas.height);

    updateLayersList();
    saveHistory();
    addFrame();
}

// Tool selection
document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        currentTool = this.dataset.tool;

        if (currentTool === 'text') {
            document.getElementById('textModal').classList.add('active');
        }
    });
});

// Drawing events
drawCanvas.addEventListener('mousedown', startDrawing);
drawCanvas.addEventListener('mousemove', draw);
drawCanvas.addEventListener('mouseup', stopDrawing);
drawCanvas.addEventListener('mouseout', stopDrawing);
drawCanvas.addEventListener('touchstart', handleTouch);
drawCanvas.addEventListener('touchmove', handleTouch);
drawCanvas.addEventListener('touchend', stopDrawing);

function startDrawing(e) {
    isDrawing = true;
    const rect = drawCanvas.getBoundingClientRect();
    lastX = e.clientX - rect.left;
    lastY = e.clientY - rect.top;

    if (currentTool === 'eyedropper') {
        const imageData = layers[currentLayer].canvas.getContext('2d').getImageData(lastX, lastY, 1, 1);
        const [r, g, b] = imageData.data;
        currentColor = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
        document.getElementById('colorPicker').value = currentColor;
        isDrawing = false;
    } else if (currentTool === 'fill') {
        floodFill(lastX, lastY, currentColor);
        isDrawing = false;
        saveHistory();
    }
}

function draw(e) {
    if (!isDrawing) return;

    const rect = drawCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = layers[currentLayer].canvas.getContext('2d');

    ctx.strokeStyle = currentColor;
    ctx.fillStyle = currentColor;
    ctx.lineWidth = currentSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = currentOpacity / 100;

    switch(currentTool) {
        case 'brush':
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(x, y);
            ctx.stroke();
            break;
        case 'eraser':
            ctx.globalCompositeOperation = 'destination-out';
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.globalCompositeOperation = 'source-over';
            break;
    }

    lastX = x;
    lastY = y;
    renderLayers();
}

function stopDrawing() {
    if (isDrawing) {
        isDrawing = false;
        saveHistory();
    }
}

function handleTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent(e.type === 'touchstart' ? 'mousedown' : 'mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    drawCanvas.dispatchEvent(mouseEvent);
}

// Control updates
document.getElementById('colorPicker').addEventListener('change', (e) => {
    currentColor = e.target.value;
});

document.getElementById('brushSize').addEventListener('input', (e) => {
    currentSize = e.target.value;
    document.getElementById('sizeDisplay').textContent = e.target.value;
});

document.getElementById('opacity').addEventListener('input', (e) => {
    currentOpacity = e.target.value;
    document.getElementById('opacityDisplay').textContent = e.target.value;
});

document.getElementById('fps').addEventListener('input', (e) => {
    document.getElementById('fpsDisplay').textContent = e.target.value;
});

// Layer management
function updateLayersList() {
    const list = document.getElementById('layersList');
    list.innerHTML = '';

    layers.forEach((layer, index) => {
        const item = document.createElement('div');
        item.className = `layer-item ${index === currentLayer ? 'active' : ''}`;
        item.innerHTML = `
            <span>${layer.name}</span>
            <div class="layer-controls">
                <button class="layer-btn" onclick="toggleLayerVisibility(${index})">👁</button>
                <button class="layer-btn" onclick="deleteLayer(${index})">🗑</button>
            </div>
        `;
        item.onclick = (e) => {
            if (!e.target.classList.contains('layer-btn')) {
                currentLayer = index;
                updateLayersList();
            }
        };
        list.appendChild(item);
    });
}

function addLayer() {
    const canvas = document.createElement('canvas');
    canvas.width = drawCanvas.width;
    canvas.height = drawCanvas.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'transparent';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    layers.push({
        id: Date.now(),
        name: `Layer ${layers.length + 1}`,
        canvas: canvas,
        visible: true,
        opacity: 100
    });
    currentLayer = layers.length - 1;
    updateLayersList();
    renderLayers();
}

function deleteLayer(index) {
    if (layers.length === 1) return;
    layers.splice(index, 1);
    currentLayer = Math.max(0, currentLayer - 1);
    updateLayersList();
    renderLayers();
}

function toggleLayerVisibility(index) {
    layers[index].visible = !layers[index].visible;
    renderLayers();
}

function renderLayers() {
    drawCtx.fillStyle = 'white';
    drawCtx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);

    layers.forEach(layer => {
        if (layer.visible) {
            drawCtx.globalAlpha = layer.opacity / 100;
            drawCtx.drawImage(layer.canvas, 0, 0);
        }
    });
    drawCtx.globalAlpha = 1;
}

// History management
function saveHistory() {
    historyStep++;
    if (historyStep < history.length) {
        history.length = historyStep;
    }

    const layerData = layers.map(layer => ({
        id: layer.id,
        name: layer.name,
        imageData: layer.canvas.toDataURL(),
        visible: layer.visible,
        opacity: layer.opacity
    }));

    history.push(layerData);
    if (history.length > 50) history.shift();
}

function undo() {
    if (historyStep > 0) {
        historyStep--;
        restoreHistory(history[historyStep]);
    }
}

function redo() {
    if (historyStep < history.length - 1) {
        historyStep++;
        restoreHistory(history[historyStep]);
    }
}

function restoreHistory(layerData) {
    layers = layerData.map(data => {
        const canvas = document.createElement('canvas');
        canvas.width = drawCanvas.width;
        canvas.height = drawCanvas.height;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.src = data.imageData;
        img.onload = () => {
            ctx.drawImage(img, 0, 0);
            renderLayers();
        };

        return {
            id: data.id,
            name: data.name,
            canvas: canvas,
            visible: data.visible,
            opacity: data.opacity
        };
    });
    updateLayersList();
}

// Flood fill algorithm
function floodFill(startX, startY, fillColor) {
    const ctx = layers[currentLayer].canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
    const pixels = imageData.data;

    const startPos = (startY * drawCanvas.width + startX) * 4;
    const startR = pixels[startPos];
    const startG = pixels[startPos + 1];
    const startB = pixels[startPos + 2];

    const fillRGB = hexToRgb(fillColor);

    if (startR === fillRGB.r && startG === fillRGB.g && startB === fillRGB.b) return;

    const stack = [[startX, startY]];

    while (stack.length > 0) {
        const [x, y] = stack.pop();
        const pos = (y * drawCanvas.width + x) * 4;

        if (x < 0 || x >= drawCanvas.width || y < 0 || y >= drawCanvas.height) continue;
        if (pixels[pos] !== startR || pixels[pos + 1] !== startG || pixels[pos + 2] !== startB) continue;

        pixels[pos] = fillRGB.r;
        pixels[pos + 1] = fillRGB.g;
        pixels[pos + 2] = fillRGB.b;
        pixels[pos + 3] = 255;

        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }

    ctx.putImageData(imageData, 0, 0);
    renderLayers();
}

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

// Text tool
function closeTextModal() {
    document.getElementById('textModal').classList.remove('active');
}

function addText() {
    const text = document.getElementById('textInput').value;
    if (!text) return;

    const ctx = layers[currentLayer].canvas.getContext('2d');
    ctx.font = `${currentSize * 4}px Arial`;
    ctx.fillStyle = currentColor;
    ctx.fillText(text, drawCanvas.width / 2 - 50, drawCanvas.height / 2);

    renderLayers();
    saveHistory();
    closeTextModal();
    document.getElementById('textInput').value = '';
}

// Image upload
document.getElementById('uploadImage').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = function() {
            const ctx = layers[currentLayer].canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);
            renderLayers();
            saveHistory();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

// Animation
function addFrame() {
    const frameData = layers.map(layer => layer.canvas.toDataURL());
    frames.push(frameData);
    updateFrameStrip();
}

function updateFrameStrip() {
    const strip = document.getElementById('frameStrip');
    strip.innerHTML = '';

    frames.forEach((frame, index) => {
        const frameEl = document.createElement('canvas');
        frameEl.className = `frame ${index === currentFrame ? 'active' : ''}`;
        frameEl.width = 60;
        frameEl.height = 60;
        const ctx = frameEl.getContext('2d');
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, 60, 60);
        img.src = frame[0];

        frameEl.onclick = () => {
            currentFrame = index;
            loadFrame(index);
            updateFrameStrip();
        };

        strip.appendChild(frameEl);
    });
}

function loadFrame(index) {
    frames[index].forEach((data, layerIndex) => {
        const img = new Image();
        img.onload = () => {
            const ctx = layers[layerIndex].canvas.getContext('2d');
            ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
            ctx.drawImage(img, 0, 0);
            renderLayers();
        };
        img.src = data;
    });
}

function playAnimation() {
    if (animationInterval) return;

    const fps = document.getElementById('fps').value;
    let frameIndex = 0;

    animationInterval = setInterval(() => {
        loadFrame(frameIndex);
        frameIndex = (frameIndex + 1) % frames.length;
    }, 1000 / fps);
}

function stopAnimation() {
    if (animationInterval) {
        clearInterval(animationInterval);
        animationInterval = null;
    }
}

// AI Effects
function showLoading() {
    document.getElementById('loading').classList.add('active');
    setTimeout(() => document.getElementById('loading').classList.remove('active'), 800);
}

function applyAIStyle(style) {
    showLoading();

    setTimeout(() => {
        const imageData = drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
        let newImageData;

        switch(style) {
            case 'pixelate': newImageData = pixelateEffect(imageData); break;
            case 'mirror': newImageData = mirrorEffect(imageData); break;
            case 'invert': newImageData = invertEffect(imageData); break;
            case 'kaleidoscope': newImageData = kaleidoscopeEffect(imageData); break;
            case 'edge': newImageData = edgeDetectionEffect(imageData); break;
            case 'glow': newImageData = glowEffect(imageData); break;
            case 'wave': newImageData = waveEffect(imageData); break;
            case 'oil': newImageData = oilPaintEffect(imageData); break;
            case 'emboss': newImageData = embossEffect(imageData); break;
            case 'mosaic': newImageData = mosaicEffect(imageData); break;
            case 'blur': newImageData = motionBlurEffect(imageData); break;
            case 'chromatic': newImageData = chromaticEffect(imageData); break;
        }

        aiCtx.putImageData(newImageData, 0, 0);
    }, 100);
}

// Effect functions
function pixelateEffect(imageData) {
    const data = imageData.data;
    const pixelSize = 15;

    for (let y = 0; y < imageData.height; y += pixelSize) {
        for (let x = 0; x < imageData.width; x += pixelSize) {
            const i = (y * imageData.width + x) * 4;
            const r = data[i], g = data[i + 1], b = data[i + 2];

            for (let py = 0; py < pixelSize; py++) {
                for (let px = 0; px < pixelSize; px++) {
                    const pi = ((y + py) * imageData.width + (x + px)) * 4;
                    if (pi < data.length) {
                        data[pi] = r;
                        data[pi + 1] = g;
                        data[pi + 2] = b;
                    }
                }
            }
        }
    }
    return imageData;
}

function mirrorEffect(imageData) {
    const data = imageData.data;
    for (let y = 0; y < imageData.height; y++) {
        for (let x = 0; x < imageData.width / 2; x++) {
            const i = (y * imageData.width + x) * 4;
            const mi = (y * imageData.width + (imageData.width - 1 - x)) * 4;
            data[mi] = data[i];
            data[mi + 1] = data[i + 1];
            data[mi + 2] = data[i + 2];
        }
    }
    return imageData;
}

function invertEffect(imageData) {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i];
        data[i + 1] = 255 - data[i + 1];
        data[i + 2] = 255 - data[i + 2];
    }
    return imageData;
}

function kaleidoscopeEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);
    const centerX = imageData.width / 2;
    const centerY = imageData.height / 2;
    const segments = 8;

    for (let y = 0; y < imageData.height; y++) {
        for (let x = 0; x < imageData.width; x++) {
            const dx = x - centerX;
            const dy = y - centerY;
            const angle = Math.atan2(dy, dx);
            const radius = Math.sqrt(dx * dx + dy * dy);

            const segmentAngle = (2 * Math.PI) / segments;
            const normalizedAngle = ((angle % segmentAngle) + segmentAngle) % segmentAngle;

            const sourceX = Math.floor(centerX + radius * Math.cos(normalizedAngle));
            const sourceY = Math.floor(centerY + radius * Math.sin(normalizedAngle));

            if (sourceX >= 0 && sourceX < imageData.width && sourceY >= 0 && sourceY < imageData.height) {
                const sourceI = (sourceY * imageData.width + sourceX) * 4;
                const targetI = (y * imageData.width + x) * 4;
                newData.data[targetI] = imageData.data[sourceI];
                newData.data[targetI + 1] = imageData.data[sourceI + 1];
                newData.data[targetI + 2] = imageData.data[sourceI + 2];
                newData.data[targetI + 3] = imageData.data[sourceI + 3];
            }
        }
    }
    return newData;
}

function edgeDetectionEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);

    for (let y = 1; y < imageData.height - 1; y++) {
        for (let x = 1; x < imageData.width - 1; x++) {
            const gx =
                -imageData.data[((y - 1) * imageData.width + (x - 1)) * 4] +
                imageData.data[((y - 1) * imageData.width + (x + 1)) * 4] +
                -2 * imageData.data[(y * imageData.width + (x - 1)) * 4] +
                2 * imageData.data[(y * imageData.width + (x + 1)) * 4] +
                -imageData.data[((y + 1) * imageData.width + (x - 1)) * 4] +
                imageData.data[((y + 1) * imageData.width + (x + 1)) * 4];

            const gy =
                -imageData.data[((y - 1) * imageData.width + (x - 1)) * 4] +
                -2 * imageData.data[((y - 1) * imageData.width + x) * 4] +
                -imageData.data[((y - 1) * imageData.width + (x + 1)) * 4] +
                imageData.data[((y + 1) * imageData.width + (x - 1)) * 4] +
                2 * imageData.data[((y + 1) * imageData.width + x) * 4] +
                imageData.data[((y + 1) * imageData.width + (x + 1)) * 4];

            const magnitude = Math.sqrt(gx * gx + gy * gy);
            const i = (y * imageData.width + x) * 4;
            newData.data[i] = magnitude;
            newData.data[i + 1] = magnitude;
            newData.data[i + 2] = magnitude;
            newData.data[i + 3] = 255;
        }
    }
    return newData;
}

function glowEffect(imageData) {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
        if (brightness < 200) {
            data[i] = Math.min(255, data[i] * 1.5);
            data[i + 1] = Math.min(255, data[i + 1] * 1.5 + 50);
            data[i + 2] = Math.min(255, data[i + 2] * 1.5 + 100);
        }
    }
    return imageData;
}

function waveEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);
    const amplitude = 25;
    const frequency = 0.04;

    for (let y = 0; y < imageData.height; y++) {
        for (let x = 0; x < imageData.width; x++) {
            const sourceX = x + Math.sin(y * frequency) * amplitude;
            const sourceY = y + Math.cos(x * frequency) * amplitude;

            if (sourceX >= 0 && sourceX < imageData.width && sourceY >= 0 && sourceY < imageData.height) {
                const sourceI = (Math.floor(sourceY) * imageData.width + Math.floor(sourceX)) * 4;
                const targetI = (y * imageData.width + x) * 4;
                newData.data[targetI] = imageData.data[sourceI];
                newData.data[targetI + 1] = imageData.data[sourceI + 1];
                newData.data[targetI + 2] = imageData.data[sourceI + 2];
                newData.data[targetI + 3] = imageData.data[sourceI + 3];
            }
        }
    }
    return newData;
}

function oilPaintEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);
    const radius = 4;

    for (let y = radius; y < imageData.height - radius; y++) {
        for (let x = radius; x < imageData.width - radius; x++) {
            const intensityCount = [];
            const rSum = [];
            const gSum = [];
            const bSum = [];

            for (let i = 0; i < 256; i++) {
                intensityCount[i] = 0;
                rSum[i] = 0;
                gSum[i] = 0;
                bSum[i] = 0;
            }

            for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                    const i = ((y + dy) * imageData.width + (x + dx)) * 4;
                    const intensity = Math.floor((imageData.data[i] + imageData.data[i + 1] + imageData.data[i + 2]) / 3);
                    intensityCount[intensity]++;
                    rSum[intensity] += imageData.data[i];
                    gSum[intensity] += imageData.data[i + 1];
                    bSum[intensity] += imageData.data[i + 2];
                }
            }

            let maxIndex = 0;
            for (let i = 0; i < 256; i++) {
                if (intensityCount[i] > intensityCount[maxIndex]) {
                    maxIndex = i;
                }
            }

            const i = (y * imageData.width + x) * 4;
            newData.data[i] = rSum[maxIndex] / intensityCount[maxIndex];
            newData.data[i + 1] = gSum[maxIndex] / intensityCount[maxIndex];
            newData.data[i + 2] = bSum[maxIndex] / intensityCount[maxIndex];
            newData.data[i + 3] = 255;
        }
    }
    return newData;
}

function embossEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);

    for (let y = 1; y < imageData.height - 1; y++) {
        for (let x = 1; x < imageData.width - 1; x++) {
            const i = (y * imageData.width + x) * 4;
            const p1 = imageData.data[((y - 1) * imageData.width + (x - 1)) * 4];
            const p2 = imageData.data[((y + 1) * imageData.width + (x + 1)) * 4];

            const diff = p1 - p2 + 128;
            newData.data[i] = diff;
            newData.data[i + 1] = diff;
            newData.data[i + 2] = diff;
            newData.data[i + 3] = 255;
        }
    }
    return newData;
}

function mosaicEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);
    const tileSize = 20;

    for (let y = 0; y < imageData.height; y += tileSize) {
        for (let x = 0; x < imageData.width; x += tileSize) {
            let r = 0, g = 0, b = 0, count = 0;

            for (let dy = 0; dy < tileSize && y + dy < imageData.height; dy++) {
                for (let dx = 0; dx < tileSize && x + dx < imageData.width; dx++) {
                    const i = ((y + dy) * imageData.width + (x + dx)) * 4;
                    r += imageData.data[i];
                    g += imageData.data[i + 1];
                    b += imageData.data[i + 2];
                    count++;
                }
            }

            r = Math.floor(r / count);
            g = Math.floor(g / count);
            b = Math.floor(b / count);

            for (let dy = 0; dy < tileSize && y + dy < imageData.height; dy++) {
                for (let dx = 0; dx < tileSize && x + dx < imageData.width; dx++) {
                    const i = ((y + dy) * imageData.width + (x + dx)) * 4;
                    newData.data[i] = r;
                    newData.data[i + 1] = g;
                    newData.data[i + 2] = b;
                    newData.data[i + 3] = 255;
                }
            }
        }
    }
    return newData;
}

function motionBlurEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);
    const blurAmount = 15;

    for (let y = 0; y < imageData.height; y++) {
        for (let x = 0; x < imageData.width; x++) {
            let r = 0, g = 0, b = 0, count = 0;

            for (let i = 0; i < blurAmount; i++) {
                const offsetX = x - i;
                if (offsetX >= 0) {
                    const idx = (y * imageData.width + offsetX) * 4;
                    r += imageData.data[idx];
                    g += imageData.data[idx + 1];
                    b += imageData.data[idx + 2];
                    count++;
                }
            }

            const i = (y * imageData.width + x) * 4;
            newData.data[i] = r / count;
            newData.data[i + 1] = g / count;
            newData.data[i + 2] = b / count;
            newData.data[i + 3] = 255;
        }
    }
    return newData;
}

function chromaticEffect(imageData) {
    const newData = aiCtx.createImageData(imageData.width, imageData.height);
    const offset = 10;

    for (let y = 0; y < imageData.height; y++) {
        for (let x = 0; x < imageData.width; x++) {
            const i = (y * imageData.width + x) * 4;

            const rX = Math.min(x + offset, imageData.width - 1);
            const rI = (y * imageData.width + rX) * 4;
            newData.data[i] = imageData.data[rI];

            newData.data[i + 1] = imageData.data[i + 1];

            const bX = Math.max(x - offset, 0);
            const bI = (y * imageData.width + bX) * 4;
            newData.data[i + 2] = imageData.data[bI + 2];

            newData.data[i + 3] = 255;
        }
    }
    return newData;
}

// Export functions
function clearCanvas() {
    layers[currentLayer].canvas.getContext('2d').fillStyle = 'white';
    layers[currentLayer].canvas.getContext('2d').fillRect(0, 0, drawCanvas.width, drawCanvas.height);
    renderLayers();
    saveHistory();
}

function exportPNG() {
    const link = document.createElement('a');
    link.download = 'artwork.png';
    link.href = aiCanvas.toDataURL();
    link.click();
}

// LocalStorage project management
function saveProjectToStorage() {
    const projectName = prompt('Enter project name:');
    if (!projectName) return;

    const projectData = {
        name: projectName,
        timestamp: Date.now(),
        layers: layers.map(layer => ({
            name: layer.name,
            imageData: layer.canvas.toDataURL(),
            visible: layer.visible,
            opacity: layer.opacity
        })),
        frames: frames
    };

    // Get existing projects
    const projects = JSON.parse(localStorage.getItem('aiSketchProjects') || '[]');
    projects.push(projectData);
    localStorage.setItem('aiSketchProjects', JSON.stringify(projects));

    alert('Project saved successfully!');
}

function openLoadModal() {
    alert('Please use "My Projects" button to view and load saved projects');
}

function openProjectsModal() {
    const projects = JSON.parse(localStorage.getItem('aiSketchProjects') || '[]');
    const list = document.getElementById('projectsList');
    list.innerHTML = '';

    if (projects.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #666;">No saved projects yet</p>';
    } else {
        projects.forEach((project, index) => {
            const item = document.createElement('div');
            item.className = 'project-item';
            const date = new Date(project.timestamp).toLocaleString();
            item.innerHTML = `
                <h4>${project.name}</h4>
                <p>Saved: ${date}</p>
            `;
            item.onclick = () => loadProjectFromStorage(index);
            list.appendChild(item);
        });
    }

    document.getElementById('projectsModal').classList.add('active');
}

function closeProjectsModal() {
    document.getElementById('projectsModal').classList.remove('active');
}

function loadProjectFromStorage(index) {
    const projects = JSON.parse(localStorage.getItem('aiSketchProjects') || '[]');
    const projectData = projects[index];

    layers = projectData.layers.map(data => {
        const canvas = document.createElement('canvas');
        canvas.width = drawCanvas.width;
        canvas.height = drawCanvas.height;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.onload = () => {
            ctx.drawImage(img, 0, 0);
            renderLayers();
        };
        img.src = data.imageData;

        return {
            id: Date.now() + Math.random(),
            name: data.name,
            canvas: canvas,
            visible: data.visible,
            opacity: data.opacity
        };
    });

    frames = projectData.frames || [];
    updateLayersList();
    updateFrameStrip();
    closeProjectsModal();
}

// Initialize app
init();
