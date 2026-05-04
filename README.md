# Interactive Gesture-Controlled Portfolio

A modern, static web portfolio featuring a fluid, gesture-controlled interactive background. Built using vanilla HTML/CSS/JavaScript and Google's MediaPipe for real-time hand tracking.

## Features

- **Fluid Wave Simulation**: The background consists of a particle grid that simulates heavy, viscous fluid (like oil or water). It reacts to your hand movements in real-time.
- **Pinch-to-Drag Interaction**: Pinch your thumb and index finger together to "grab" the hero text on the screen and drag it around! 
- **Virtual Hand Skeleton**: When your hand approaches interactive elements, a futuristic glowing skeleton (lines and dots) fades in to show your hand's exact position.
- **Privacy First**: The webcam feed is processed entirely locally in your browser. No video data is recorded, saved, or sent anywhere.

## Technologies Used

- **HTML5 & CSS3**: For structure and the premium dark-mode layout.
- **Vanilla JavaScript**: For the fluid wave physics engine and interaction logic.
- **HTML5 Canvas**: For rendering the high-performance particle grid and hand skeletons.
- **MediaPipe Hands**: For lightweight, accurate, in-browser hand tracking.

## How to Run Locally

Since this project requires access to your webcam, it **must** be run on a local web server (opening the `index.html` directly will block camera access due to browser security policies).

1. Clone this repository:
   ```bash
   git clone https://github.com/DinukaD-24/gesture-controlled-portfolio.git
   cd gesture-controlled-portfolio
   ```
2. Start a local server. If you have Node.js installed, you can use `npx serve`:
   ```bash
   npx serve
   ```
   Or using Python:
   ```bash
   python -m http.server 3000
   ```
3. Open your browser and navigate to `http://localhost:3000` (or whichever port your server uses).
4. Allow camera permissions when prompted.
5. Move your hands in front of the camera to interact with the fluid background, and pinch to grab the text!

## License

This project is open-source and available under the MIT License.