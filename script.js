const videoElement = document.getElementsByClassName('input_video')[0];
const canvasElement = document.getElementById('canvas');
const canvasCtx = canvasElement.getContext('2d');
const statusMsg = document.getElementById('statusMsg');
const draggableText = document.getElementById('draggableText');

// --- Water Wave Grid System ---
const spacing = 18; // Distance between dots
let cols, rows;
let currentBuffer = [];
let previousBuffer = [];
const damping = 0.92; // Lowered damping to make it feel viscous and heavy like oil

// --- Drag State ---
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;
let isPinching = false;
let fingerDots = [];
let handSkeletons = [];

function initGrid() {
    canvasElement.width = window.innerWidth;
    canvasElement.height = window.innerHeight;
    
    cols = Math.ceil(canvasElement.width / spacing);
    rows = Math.ceil(canvasElement.height / spacing);
    
    currentBuffer = new Float32Array(cols * rows);
    previousBuffer = new Float32Array(cols * rows);
}

function resizeCanvas() {
    initGrid();
}

function addDisturbance(x, y, radius, strength) {
    let cx = Math.floor(x / spacing);
    let cy = Math.floor(y / spacing);
    let r = Math.floor(radius / spacing);
    
    for (let i = -r; i <= r; i++) {
        for (let j = -r; j <= r; j++) {
            if (i*i + j*j <= r*r) {
                let tx = cx + i;
                let ty = cy + j;
                if (tx > 0 && tx < cols - 1 && ty > 0 && ty < rows - 1) {
                    previousBuffer[tx + ty * cols] = strength;
                }
            }
        }
    }
}

function processWaves() {
    for (let i = 1; i < cols - 1; i++) {
        for (let j = 1; j < rows - 1; j++) {
            let index = i + j * cols;
            
            currentBuffer[index] = (
                previousBuffer[i - 1 + j * cols] +
                previousBuffer[i + 1 + j * cols] +
                previousBuffer[i + (j - 1) * cols] +
                previousBuffer[i + (j + 1) * cols]
            ) / 2 - currentBuffer[index];
            
            currentBuffer[index] *= damping;
        }
    }
    
    // Swap buffers
    let temp = previousBuffer;
    previousBuffer = currentBuffer;
    currentBuffer = temp;
}

function drawGrid() {
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    
    for (let i = 1; i < cols - 1; i++) {
        for (let j = 1; j < rows - 1; j++) {
            let index = i + j * cols;
            let val = currentBuffer[index];
            
            // Calculate gradient for displacement (refraction effect)
            let dx = currentBuffer[i + 1 + j * cols] - currentBuffer[i - 1 + j * cols];
            let dy = currentBuffer[i + (j + 1) * cols] - currentBuffer[i + (j - 1) * cols];
            
            // Softer displacement for smooth oil feel
            let x = i * spacing + dx * 0.08;
            let y = j * spacing + dy * 0.08;
            
            // Smoother size variation
            let size = 1.5 + val * 0.015;
            size = Math.max(1, Math.min(size, 4)); // Clamp size
            
            // Darker, calmer colors to reduce eye strain
            let alpha = Math.min(0.6, Math.max(0.1, 0.3 + val * 0.005));
            let r = Math.max(0, Math.min(20, val * 0.1));
            let g = Math.max(20, Math.min(90, 45 + val * 0.3));
            let b = Math.max(80, Math.min(200, 140 + val * 0.8));
            
            canvasCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            canvasCtx.beginPath();
            canvasCtx.arc(x, y, size, 0, Math.PI * 2);
            canvasCtx.fill();
        }
    }

    // Draw full hand skeleton if near text
    const HAND_CONNECTIONS = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20],
      [0, 17]
    ];
    
    for (let skeleton of handSkeletons) {
        canvasCtx.strokeStyle = isPinching ? 'rgba(0, 210, 255, 0.6)' : 'rgba(0, 210, 255, 0.2)';
        canvasCtx.lineWidth = 2;
        for (let conn of HAND_CONNECTIONS) {
            let p1 = skeleton[conn[0]];
            let p2 = skeleton[conn[1]];
            canvasCtx.beginPath();
            canvasCtx.moveTo(p1.x, p1.y);
            canvasCtx.lineTo(p2.x, p2.y);
            canvasCtx.stroke();
        }
        
        canvasCtx.fillStyle = isPinching ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.4)';
        for (let point of skeleton) {
            canvasCtx.beginPath();
            canvasCtx.arc(point.x, point.y, 3, 0, Math.PI * 2);
            canvasCtx.fill();
        }
    }

    // Draw virtual finger dots for grabbing
    for (let dot of fingerDots) {
        canvasCtx.fillStyle = isPinching ? 'rgba(0, 210, 255, 0.9)' : 'rgba(255, 255, 255, 0.6)';
        canvasCtx.beginPath();
        canvasCtx.arc(dot.x, dot.y, isPinching ? 10 : 6, 0, Math.PI * 2);
        canvasCtx.shadowBlur = 15;
        canvasCtx.shadowColor = canvasCtx.fillStyle;
        canvasCtx.fill();
        canvasCtx.shadowBlur = 0; // reset
    }
}

function animate() {
    processWaves();
    drawGrid();
    requestAnimationFrame(animate);
}

window.addEventListener('resize', resizeCanvas);
initGrid();
animate();

function checkPinch(x1, y1, x2, y2) {
    let dx = x2 - x1;
    let dy = y2 - y1;
    return Math.sqrt(dx*dx + dy*dy) < 50; // Pinch distance threshold in pixels
}

// --- MediaPipe Hand Tracking ---
function onResults(results) {
    if (statusMsg && !statusMsg.classList.contains('hidden') && results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
         statusMsg.classList.add('hidden');
    }

    fingerDots = [];
    handSkeletons = [];
    let newPinching = false;
    let currentPinchPoint = null;
    let rect = draggableText.getBoundingClientRect();

    if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
            // Gather all scaled landmarks and check if near text
            let scaledLandmarks = [];
            let isNearText = false;
            
            for (let landmark of landmarks) {
                let x = (1 - landmark.x) * canvasElement.width;
                let y = landmark.y * canvasElement.height;
                scaledLandmarks.push({x, y});
                
                // If any point is near the text bounding box (within 200px margin)
                if (!isNearText) {
                    if (x > rect.left - 200 && x < rect.right + 200 &&
                        y > rect.top - 200 && y < rect.bottom + 200) {
                        isNearText = true;
                    }
                }
            }
            
            if (isNearText) {
                handSkeletons.push(scaledLandmarks);
            }

            // Thumb tip (4) and Index tip (8) for pinch
            let thumb = landmarks[4];
            let index = landmarks[8];
            
            let tx = (1 - thumb.x) * canvasElement.width;
            let ty = thumb.y * canvasElement.height;
            
            let ix = (1 - index.x) * canvasElement.width;
            let iy = index.y * canvasElement.height;
            
            fingerDots.push({x: tx, y: ty});
            fingerDots.push({x: ix, y: iy});
            
            if (checkPinch(tx, ty, ix, iy)) {
                newPinching = true;
                currentPinchPoint = {
                    x: (tx + ix) / 2,
                    y: (ty + iy) / 2
                };
            }

            // Track key points for water disturbance: Palm base (0), Middle tip (12)
            const pointsToTrack = [0, 12]; 
            
            for (let i of pointsToTrack) {
                let landmark = landmarks[i];
                let x = (1 - landmark.x) * canvasElement.width;
                let y = landmark.y * canvasElement.height;
                
                // Add a wider, softer wave disturbance for the heavy "oil" effect
                addDisturbance(x, y, 70, 70); 
            }
        }
    }

    // --- Dragging Logic ---
    if (newPinching && !isPinching) {
        // Just started pinch
        if (currentPinchPoint) {
            // Check if pinch is within the text bounding box
            if (currentPinchPoint.x >= rect.left && currentPinchPoint.x <= rect.right &&
                currentPinchPoint.y >= rect.top && currentPinchPoint.y <= rect.bottom) {
                
                isDragging = true;
                draggableText.classList.add('grabbing');
                
                dragOffsetX = currentPinchPoint.x - rect.left;
                dragOffsetY = currentPinchPoint.y - rect.top;
                
                // Convert to fixed px for dragging
                draggableText.style.left = rect.left + 'px';
                draggableText.style.top = rect.top + 'px';
                draggableText.style.transform = 'none'; // Override initial CSS
            }
        }
    } else if (newPinching && isPinching) {
        // Continuing pinch
        if (isDragging && currentPinchPoint) {
            draggableText.style.left = (currentPinchPoint.x - dragOffsetX) + 'px';
            draggableText.style.top = (currentPinchPoint.y - dragOffsetY) + 'px';
        }
    } else if (!newPinching) {
        // Released pinch
        isDragging = false;
        draggableText.classList.remove('grabbing');
    }

    isPinching = newPinching;
}

const hands = new Hands({locateFile: (file) => {
  return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});

hands.setOptions({
  maxNumHands: 2,
  modelComplexity: 1,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

hands.onResults(onResults);

const camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({image: videoElement});
  },
  width: 640,
  height: 480
});

camera.start().then(() => {
    if(statusMsg) {
        statusMsg.innerText = "Camera active. Pinch your fingers to grab text!";
    }
}).catch(err => {
    console.error("Camera error:", err);
    if(statusMsg) {
        statusMsg.innerText = "Error accessing camera. Please ensure permissions are granted.";
        statusMsg.style.color = "#ff4444";
        statusMsg.style.borderColor = "#ff4444";
        statusMsg.style.background = "rgba(255, 68, 68, 0.1)";
    }
});
