// ============================================================
// MOTO X3M - Jogo de Moto Radical
// HTML5 Canvas + JavaScript
// ============================================================

(function () {
    "use strict";

    // ---- Constants ----
    const GRAVITY = 0.4;
    const BIKE_WHEEL_RADIUS = 18;
    const BIKE_FRAME_LENGTH = 55;
    const MAX_SPEED = 12;
    const ACCEL_FORCE = 0.35;
    const BRAKE_FORCE = 0.25;
    const LEAN_TORQUE = 0.0045;
    const AIR_LEAN_TORQUE = 0.007;
    const FRICTION = 0.985;
    const BOUNCE = 0.3;
    const WHEEL_GROUND_FRICTION = 0.92;
    const DEATH_ANGLE = Math.PI * 0.55;
    const FLIP_THRESHOLD = Math.PI * 1.8;
    const CAMERA_SMOOTH = 0.08;
    const CAMERA_LOOK_AHEAD = 200;

    // ---- Canvas Setup ----
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    // ---- Game State ----
    let gameState = "menu"; // menu, levelSelect, playing, dead, complete
    let currentLevel = 0;
    let timer = 0;
    let flipBonus = 0;
    let totalFlips = 0;
    let deathCount = 0;
    let bestTimes = JSON.parse(localStorage.getItem("motoX3M_bestTimes") || "{}");
    let levelStars = JSON.parse(localStorage.getItem("motoX3M_stars") || "{}");
    let unlockedLevels = parseInt(localStorage.getItem("motoX3M_unlocked") || "1");

    // ---- Input ----
    const keys = {};
    window.addEventListener("keydown", (e) => {
        keys[e.key.toLowerCase()] = true;
        keys[e.code] = true;
        if (gameState === "dead") {
            restartLevel();
        }
    });
    window.addEventListener("keyup", (e) => {
        keys[e.key.toLowerCase()] = false;
        keys[e.code] = false;
    });

    // ---- Mobile Detection & Controls ----
    const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry/i.test(navigator.userAgent);
    const mobileControls = document.getElementById("mobile-controls");
    const mobileKeys = { left: false, right: false, accel: false, brake: false };

    function setupMobileControls() {
        if (!isMobile) return;
        mobileControls.classList.remove("hidden");

        const buttons = {
            "btn-left": "left",
            "btn-right": "right",
            "btn-accel": "accel",
            "btn-brake": "brake",
        };

        Object.entries(buttons).forEach(([id, key]) => {
            const btn = document.getElementById(id);
            btn.addEventListener("touchstart", (e) => {
                e.preventDefault();
                mobileKeys[key] = true;
                btn.classList.add("active");
            });
            btn.addEventListener("touchend", (e) => {
                e.preventDefault();
                mobileKeys[key] = false;
                btn.classList.remove("active");
            });
        });
    }

    function isAccel() {
        return keys["arrowup"] || keys["w"] || mobileKeys.accel;
    }
    function isBrake() {
        return keys["arrowdown"] || keys["s"] || mobileKeys.brake;
    }
    function isLeanBack() {
        return keys["arrowleft"] || keys["a"] || mobileKeys.left;
    }
    function isLeanForward() {
        return keys["arrowright"] || keys["d"] || mobileKeys.right;
    }

    // ---- Bike (Verlet-based two-wheel system) ----
    let bike = null;

    function createBike(x, y) {
        return {
            // Rear wheel
            rx: x - BIKE_FRAME_LENGTH / 2,
            ry: y,
            rvx: 0,
            rvy: 0,
            // Front wheel
            fx: x + BIKE_FRAME_LENGTH / 2,
            fy: y,
            fvx: 0,
            fvy: 0,
            // State
            angle: 0,
            angularVel: 0,
            onGround: false,
            rearOnGround: false,
            frontOnGround: false,
            dead: false,
            wheelSpeed: 0,
            // Flip tracking
            totalRotation: 0,
            lastAngle: 0,
            wasInAir: false,
        };
    }

    // ---- Camera ----
    let camera = { x: 0, y: 0, targetX: 0, targetY: 0 };

    function updateCamera() {
        if (!bike) return;
        const cx = (bike.rx + bike.fx) / 2;
        const cy = (bike.ry + bike.fy) / 2;
        camera.targetX = cx + Math.cos(bike.angle) * CAMERA_LOOK_AHEAD - canvas.width / 2;
        camera.targetY = cy - 150 - canvas.height / 2;
        camera.x += (camera.targetX - camera.x) * CAMERA_SMOOTH;
        camera.y += (camera.targetY - camera.y) * CAMERA_SMOOTH;
    }

    // ---- Particles ----
    let particles = [];

    function addParticles(x, y, color, count, speed) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = Math.random() * speed;
            particles.push({
                x,
                y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s - 2,
                life: 1,
                decay: 0.02 + Math.random() * 0.03,
                color,
                size: 2 + Math.random() * 4,
            });
        }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1;
            p.life -= p.decay;
            if (p.life <= 0) particles.splice(i, 1);
        }
    }

    function drawParticles() {
        particles.forEach((p) => {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x - camera.x, p.y - camera.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    // ---- Levels ----
    const levels = [
        // Level 1 - Tutorial: gentle slopes
        {
            name: "Fase 1 - Inicio",
            starTimes: [15, 25, 40],
            spawnX: 100,
            spawnY: 200,
            terrain: generateTerrain1(),
            obstacles: generateObstacles1(),
            checkpoints: [1500, 3000],
            finishX: 4500,
            bgColor1: "#1a1a2e",
            bgColor2: "#16213e",
            groundColor: "#2d5016",
            dirtColor: "#3a2a1a",
        },
        // Level 2 - Ramps and gaps
        {
            name: "Fase 2 - Rampas",
            starTimes: [18, 30, 45],
            spawnX: 100,
            spawnY: 200,
            terrain: generateTerrain2(),
            obstacles: generateObstacles2(),
            checkpoints: [1800, 3500],
            finishX: 5000,
            bgColor1: "#0f3460",
            bgColor2: "#16213e",
            groundColor: "#1a5c2a",
            dirtColor: "#2a1a0a",
        },
        // Level 3 - Obstacles
        {
            name: "Fase 3 - Perigo",
            starTimes: [20, 35, 50],
            spawnX: 100,
            spawnY: 200,
            terrain: generateTerrain3(),
            obstacles: generateObstacles3(),
            checkpoints: [2000, 4000],
            finishX: 5500,
            bgColor1: "#1a0a2e",
            bgColor2: "#2d1b69",
            groundColor: "#3d1a1a",
            dirtColor: "#1a0a0a",
        },
        // Level 4 - Loops and jumps
        {
            name: "Fase 4 - Loucura",
            starTimes: [22, 38, 55],
            spawnX: 100,
            spawnY: 200,
            terrain: generateTerrain4(),
            obstacles: generateObstacles4(),
            checkpoints: [2200, 4400],
            finishX: 6000,
            bgColor1: "#0a1628",
            bgColor2: "#162d50",
            groundColor: "#1a3d1a",
            dirtColor: "#0a1a0a",
        },
        // Level 5 - Ultimate challenge
        {
            name: "Fase 5 - Inferno",
            starTimes: [25, 40, 60],
            spawnX: 100,
            spawnY: 200,
            terrain: generateTerrain5(),
            obstacles: generateObstacles5(),
            checkpoints: [2500, 5000],
            finishX: 7000,
            bgColor1: "#2e0a0a",
            bgColor2: "#1a0505",
            groundColor: "#4a1a0a",
            dirtColor: "#2a0a00",
        },
        // Level 6 - Expert
        {
            name: "Fase 6 - Extremo",
            starTimes: [28, 45, 65],
            spawnX: 100,
            spawnY: 200,
            terrain: generateTerrain6(),
            obstacles: generateObstacles6(),
            checkpoints: [2000, 4000, 6000],
            finishX: 7500,
            bgColor1: "#0a0a2e",
            bgColor2: "#050520",
            groundColor: "#1a2d1a",
            dirtColor: "#0a1a05",
        },
    ];

    // ---- Terrain Generators ----
    function generateTerrain1() {
        const points = [];
        let x = -200;
        const baseY = 400;

        // Flat start
        while (x < 400) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Small hill
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            points.push({ x, y: baseY - Math.sin(t * Math.PI) * 80 });
            x += 40;
        }
        // Flat
        while (x < 1200) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Ramp up
        for (let i = 0; i < 6; i++) {
            points.push({ x, y: baseY - i * 20 });
            x += 50;
        }
        // Ramp down
        for (let i = 5; i >= 0; i--) {
            points.push({ x, y: baseY - i * 20 });
            x += 50;
        }
        // Flat
        while (x < 2200) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Rolling hills
        for (let i = 0; i < 30; i++) {
            points.push({ x, y: baseY - Math.sin(i * 0.4) * 50 });
            x += 40;
        }
        // Downhill
        for (let i = 0; i < 8; i++) {
            points.push({ x, y: baseY + i * 15 });
            x += 50;
        }
        // Flat to finish
        while (x < 4800) {
            points.push({ x, y: baseY + 120 });
            x += 50;
        }
        return points;
    }

    function generateObstacles1() {
        return [
            { type: "ramp", x: 800, y: 400, w: 100, h: 40 },
            { type: "ramp", x: 1800, y: 400, w: 120, h: 50 },
            { type: "boost", x: 2500, y: 370, w: 80, h: 20 },
        ];
    }

    function generateTerrain2() {
        const points = [];
        let x = -200;
        const baseY = 400;

        // Start flat
        while (x < 300) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Big ramp
        for (let i = 0; i < 8; i++) {
            points.push({ x, y: baseY - i * 25 });
            x += 40;
        }
        // Gap (no terrain for a stretch - terrain drops and comes back)
        points.push({ x, y: baseY - 200 });
        x += 30;
        points.push({ x, y: baseY + 200 });
        x += 250;
        points.push({ x, y: baseY + 200 });
        x += 30;
        points.push({ x, y: baseY });
        // Flat
        while (x < 1500) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Series of small jumps
        for (let j = 0; j < 3; j++) {
            for (let i = 0; i <= 6; i++) {
                const t = i / 6;
                points.push({
                    x,
                    y: baseY - Math.sin(t * Math.PI) * 60,
                });
                x += 35;
            }
            x += 40;
            points.push({ x, y: baseY });
            x += 50;
        }
        // Big hill
        for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            points.push({
                x,
                y: baseY - Math.sin(t * Math.PI) * 150,
            });
            x += 35;
        }
        // Downhill with bumps
        for (let i = 0; i < 20; i++) {
            points.push({
                x,
                y: baseY + i * 8 + Math.sin(i * 1.5) * 20,
            });
            x += 40;
        }
        // Flat to finish
        const finishY = baseY + 160;
        while (x < 5300) {
            points.push({ x, y: finishY });
            x += 50;
        }
        return points;
    }

    function generateObstacles2() {
        return [
            { type: "ramp", x: 300, y: 400, w: 120, h: 55 },
            { type: "spike", x: 1200, y: 390, w: 40, h: 30 },
            { type: "ramp", x: 2800, y: 400, w: 100, h: 45 },
            { type: "boost", x: 3500, y: 370, w: 80, h: 20 },
            { type: "tnt", x: 4200, y: 550, w: 40, h: 40 },
        ];
    }

    function generateTerrain3() {
        const points = [];
        let x = -200;
        const baseY = 400;

        while (x < 300) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Steep up
        for (let i = 0; i < 6; i++) {
            points.push({ x, y: baseY - i * 30 });
            x += 35;
        }
        // Plateau
        while (x < 700) {
            points.push({ x, y: baseY - 180 });
            x += 50;
        }
        // Drop
        points.push({ x, y: baseY - 180 });
        x += 20;
        points.push({ x, y: baseY });
        x += 20;
        // Flat with obstacles
        while (x < 1500) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Wavy terrain
        for (let i = 0; i < 40; i++) {
            points.push({
                x,
                y: baseY - Math.sin(i * 0.3) * 60 - Math.cos(i * 0.5) * 30,
            });
            x += 35;
        }
        // Sharp V valley
        for (let i = 0; i < 8; i++) {
            points.push({ x, y: baseY + i * 30 });
            x += 30;
        }
        for (let i = 7; i >= 0; i--) {
            points.push({ x, y: baseY + i * 30 });
            x += 30;
        }
        // More flat
        while (x < 4500) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Ramp to finish
        for (let i = 0; i < 6; i++) {
            points.push({ x, y: baseY - i * 15 });
            x += 50;
        }
        while (x < 5800) {
            points.push({ x, y: baseY - 90 });
            x += 50;
        }
        return points;
    }

    function generateObstacles3() {
        return [
            { type: "spike", x: 900, y: 390, w: 40, h: 30 },
            { type: "tnt", x: 1100, y: 390, w: 40, h: 40 },
            { type: "spike", x: 1300, y: 390, w: 40, h: 30 },
            { type: "saw", x: 2000, y: 320, r: 30 },
            { type: "saw", x: 2500, y: 350, r: 25 },
            { type: "tnt", x: 3200, y: 390, w: 40, h: 40 },
            { type: "ramp", x: 3800, y: 400, w: 120, h: 50 },
            { type: "boost", x: 4200, y: 370, w: 80, h: 20 },
        ];
    }

    function generateTerrain4() {
        const points = [];
        let x = -200;
        const baseY = 400;

        while (x < 300) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Launch ramp
        for (let i = 0; i < 10; i++) {
            points.push({ x, y: baseY - i * 25 });
            x += 30;
        }
        // Big gap
        points.push({ x, y: baseY - 250 });
        x += 20;
        points.push({ x, y: baseY + 300 });
        x += 400;
        points.push({ x, y: baseY + 300 });
        x += 20;
        points.push({ x, y: baseY - 50 });
        x += 40;
        // Rolling terrain
        for (let i = 0; i < 30; i++) {
            points.push({
                x,
                y: baseY - 50 + Math.sin(i * 0.4) * 70,
            });
            x += 35;
        }
        // Loop preparation - speed ramp
        while (x < 2800) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Loop (circular)
        const loopCX = x + 150;
        const loopCY = baseY - 150;
        const loopR = 150;
        for (let i = 0; i <= 40; i++) {
            const a = Math.PI / 2 + (i / 40) * Math.PI * 2;
            points.push({
                x: loopCX + Math.cos(a) * loopR,
                y: loopCY + Math.sin(a) * loopR,
            });
        }
        x = loopCX + loopR + 50;
        // After loop
        while (x < 4000) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Staircase up
        for (let i = 0; i < 10; i++) {
            points.push({ x, y: baseY - i * 30 });
            x += 20;
            points.push({ x, y: baseY - i * 30 });
            x += 40;
        }
        // Slide down
        for (let i = 9; i >= 0; i--) {
            points.push({ x, y: baseY - i * 30 });
            x += 50;
        }
        // Finish flat
        while (x < 6300) {
            points.push({ x, y: baseY });
            x += 50;
        }
        return points;
    }

    function generateObstacles4() {
        return [
            { type: "ramp", x: 300, y: 400, w: 140, h: 60 },
            { type: "boost", x: 2400, y: 370, w: 100, h: 20 },
            { type: "saw", x: 3500, y: 360, r: 30 },
            { type: "spike", x: 4200, y: 250, w: 40, h: 30 },
            { type: "tnt", x: 5000, y: 390, w: 40, h: 40 },
            { type: "ramp", x: 5500, y: 400, w: 100, h: 45 },
        ];
    }

    function generateTerrain5() {
        const points = [];
        let x = -200;
        const baseY = 400;

        while (x < 200) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Steep launch
        for (let i = 0; i < 8; i++) {
            points.push({ x, y: baseY - i * 35 });
            x += 25;
        }
        // Multiple gaps
        for (let g = 0; g < 2; g++) {
            points.push({ x, y: baseY - 280 });
            x += 15;
            points.push({ x, y: baseY + 200 });
            x += 200;
            points.push({ x, y: baseY + 200 });
            x += 15;
            points.push({ x, y: baseY - 100 });
            x += 30;
            // Small flat between gaps
            for (let i = 0; i < 4; i++) {
                points.push({ x, y: baseY - 100 });
                x += 40;
            }
            // Another launch
            for (let i = 0; i < 5; i++) {
                points.push({ x, y: baseY - 100 - i * 30 });
                x += 30;
            }
        }
        // Landing
        for (let i = 5; i >= 0; i--) {
            points.push({ x, y: baseY - i * 20 });
            x += 40;
        }
        // Crazy wavy section
        for (let i = 0; i < 50; i++) {
            points.push({
                x,
                y: baseY + Math.sin(i * 0.5) * 80 + Math.cos(i * 0.3) * 40,
            });
            x += 30;
        }
        // Double loop
        for (let loop = 0; loop < 2; loop++) {
            const lx = x + 120;
            const ly = baseY - 120;
            const lr = 120;
            for (let i = 0; i <= 30; i++) {
                const a = Math.PI / 2 + (i / 30) * Math.PI * 2;
                points.push({
                    x: lx + Math.cos(a) * lr,
                    y: ly + Math.sin(a) * lr,
                });
            }
            x = lx + lr + 100;
            while (x % 50 !== 0) x++;
            for (let i = 0; i < 4; i++) {
                points.push({ x, y: baseY });
                x += 50;
            }
        }
        // Final stretch - downhill
        for (let i = 0; i < 15; i++) {
            points.push({
                x,
                y: baseY + i * 10 + Math.sin(i * 0.8) * 15,
            });
            x += 40;
        }
        const finY = baseY + 150;
        while (x < 7300) {
            points.push({ x, y: finY });
            x += 50;
        }
        return points;
    }

    function generateObstacles5() {
        return [
            { type: "ramp", x: 200, y: 400, w: 150, h: 65 },
            { type: "spike", x: 1600, y: 290, w: 50, h: 35 },
            { type: "tnt", x: 2000, y: 290, w: 40, h: 40 },
            { type: "saw", x: 2800, y: 340, r: 35 },
            { type: "boost", x: 3200, y: 370, w: 100, h: 20 },
            { type: "saw", x: 3800, y: 300, r: 30 },
            { type: "spike", x: 4500, y: 380, w: 50, h: 35 },
            { type: "tnt", x: 5200, y: 390, w: 40, h: 40 },
            { type: "boost", x: 5800, y: 370, w: 80, h: 20 },
            { type: "ramp", x: 6200, y: 540, w: 120, h: 50 },
        ];
    }

    function generateTerrain6() {
        const points = [];
        let x = -200;
        const baseY = 400;

        while (x < 300) {
            points.push({ x, y: baseY });
            x += 50;
        }
        // Roller coaster section
        for (let i = 0; i < 60; i++) {
            const amplitude = 60 + Math.sin(i * 0.15) * 40;
            points.push({
                x,
                y: baseY - Math.sin(i * 0.35) * amplitude,
            });
            x += 30;
        }
        // Flat bridge
        while (x < 2800) {
            points.push({ x, y: baseY - 50 });
            x += 50;
        }
        // Big drop
        for (let i = 0; i < 10; i++) {
            points.push({ x, y: baseY - 50 + i * 40 });
            x += 30;
        }
        // Bottom flat
        const bottomY = baseY + 350;
        while (x < 3800) {
            points.push({ x, y: bottomY });
            x += 50;
        }
        // Climb back up with steps
        for (let i = 0; i < 15; i++) {
            points.push({ x, y: bottomY - i * 25 });
            x += 25;
            points.push({ x, y: bottomY - i * 25 });
            x += 35;
        }
        // High plateau
        while (x < 5500) {
            points.push({ x, y: baseY - 25 });
            x += 50;
        }
        // Triple loop
        for (let loop = 0; loop < 3; loop++) {
            const lx = x + 100;
            const ly = baseY - 125;
            const lr = 100;
            for (let i = 0; i <= 25; i++) {
                const a = Math.PI / 2 + (i / 25) * Math.PI * 2;
                points.push({
                    x: lx + Math.cos(a) * lr,
                    y: ly + Math.sin(a) * lr,
                });
            }
            x = lx + lr + 60;
        }
        // Final downhill
        while (x < 7800) {
            points.push({ x, y: baseY });
            x += 50;
        }
        return points;
    }

    function generateObstacles6() {
        return [
            { type: "spike", x: 500, y: 370, w: 40, h: 30 },
            { type: "saw", x: 1200, y: 300, r: 30 },
            { type: "tnt", x: 1800, y: 370, w: 40, h: 40 },
            { type: "boost", x: 2400, y: 320, w: 100, h: 20 },
            { type: "spike", x: 3200, y: 740, w: 50, h: 35 },
            { type: "saw", x: 3600, y: 710, r: 35 },
            { type: "boost", x: 4800, y: 345, w: 100, h: 20 },
            { type: "ramp", x: 5200, y: 375, w: 130, h: 55 },
            { type: "tnt", x: 6800, y: 390, w: 40, h: 40 },
            { type: "spike", x: 7200, y: 390, w: 50, h: 35 },
        ];
    }

    function baseYAt(targetX, levelIdx) {
        const terrain =
            levelIdx !== undefined ? levels[levelIdx].terrain : levels[currentLevel].terrain;
        for (let i = 0; i < terrain.length - 1; i++) {
            if (targetX >= terrain[i].x && targetX < terrain[i + 1].x) {
                const t = (targetX - terrain[i].x) / (terrain[i + 1].x - terrain[i].x);
                return terrain[i].y + (terrain[i + 1].y - terrain[i].y) * t;
            }
        }
        return 400;
    }

    // ---- Checkpoint ----
    let lastCheckpointX = 0;
    let checkpointTimer = 0;

    // ---- Physics ----
    function getTerrainYAtX(tx) {
        const terrain = levels[currentLevel].terrain;
        for (let i = 0; i < terrain.length - 1; i++) {
            if (tx >= terrain[i].x && tx < terrain[i + 1].x) {
                const t = (tx - terrain[i].x) / (terrain[i + 1].x - terrain[i].x);
                return terrain[i].y + (terrain[i + 1].y - terrain[i].y) * t;
            }
        }
        if (tx < terrain[0].x) return terrain[0].y;
        return terrain[terrain.length - 1].y;
    }

    function getTerrainNormalAtX(tx) {
        const terrain = levels[currentLevel].terrain;
        for (let i = 0; i < terrain.length - 1; i++) {
            if (tx >= terrain[i].x && tx < terrain[i + 1].x) {
                const dx = terrain[i + 1].x - terrain[i].x;
                const dy = terrain[i + 1].y - terrain[i].y;
                const len = Math.sqrt(dx * dx + dy * dy);
                return { x: -dy / len, y: dx / len };
            }
        }
        return { x: 0, y: -1 };
    }

    function resolveWheelTerrain(wx, wy, wvx, wvy) {
        const groundY = getTerrainYAtX(wx);
        const penetration = wy + BIKE_WHEEL_RADIUS - groundY;

        if (penetration > 0) {
            const normal = getTerrainNormalAtX(wx);
            const newY = groundY - BIKE_WHEEL_RADIUS;

            // Reflect velocity along normal
            const dot = wvx * normal.x + wvy * normal.y;
            let nvx = wvx - 2 * dot * normal.x * BOUNCE;
            let nvy = wvy - 2 * dot * normal.y * BOUNCE;

            // Ground friction
            nvx *= WHEEL_GROUND_FRICTION;
            nvy *= WHEEL_GROUND_FRICTION;

            return { x: wx, y: newY, vx: nvx, vy: Math.min(nvy, 0), onGround: true, normal };
        }
        return { x: wx, y: wy, vx: wvx, vy: wvy, onGround: false, normal: null };
    }

    function enforceDistance(b) {
        const dx = b.fx - b.rx;
        const dy = b.fy - b.ry;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist === 0) return;

        const diff = (dist - BIKE_FRAME_LENGTH) / dist;
        const halfDx = dx * diff * 0.5;
        const halfDy = dy * diff * 0.5;

        b.rx += halfDx;
        b.ry += halfDy;
        b.fx -= halfDx;
        b.fy -= halfDy;

        // Also adjust velocities
        b.rvx += halfDx * 0.5;
        b.rvy += halfDy * 0.5;
        b.fvx -= halfDx * 0.5;
        b.fvy -= halfDy * 0.5;
    }

    function updateBike() {
        if (!bike || bike.dead) return;

        const b = bike;

        // Gravity
        b.rvy += GRAVITY;
        b.fvy += GRAVITY;

        // Input
        const angle = Math.atan2(b.fy - b.ry, b.fx - b.rx);
        b.angle = angle;

        const inAir = !b.rearOnGround && !b.frontOnGround;

        if (isAccel()) {
            const force = ACCEL_FORCE;
            b.rvx += Math.cos(angle) * force;
            b.rvy += Math.sin(angle) * force;
            b.fvx += Math.cos(angle) * force;
            b.fvy += Math.sin(angle) * force;
            b.wheelSpeed = Math.min(b.wheelSpeed + 0.3, MAX_SPEED);

            // Dirt particles when on ground
            if (b.rearOnGround) {
                addParticles(b.rx, b.ry + BIKE_WHEEL_RADIUS, "#8B4513", 2, 3);
            }
        } else {
            b.wheelSpeed *= 0.98;
        }

        if (isBrake()) {
            b.rvx *= 1 - BRAKE_FORCE;
            b.rvy *= 0.99;
            b.fvx *= 1 - BRAKE_FORCE;
            b.fvy *= 0.99;
            b.wheelSpeed *= 0.9;

            if (b.rearOnGround || b.frontOnGround) {
                addParticles(
                    b.rearOnGround ? b.rx : b.fx,
                    (b.rearOnGround ? b.ry : b.fy) + BIKE_WHEEL_RADIUS,
                    "#ffaa00",
                    1,
                    2
                );
            }
        }

        // Lean controls
        const leanForce = inAir ? AIR_LEAN_TORQUE : LEAN_TORQUE;
        if (isLeanBack()) {
            // Rotate bike counterclockwise
            const perpX = -Math.sin(angle) * leanForce * BIKE_FRAME_LENGTH;
            const perpY = Math.cos(angle) * leanForce * BIKE_FRAME_LENGTH;
            b.fvx -= perpX;
            b.fvy -= perpY;
            b.rvx += perpX;
            b.rvy += perpY;
        }
        if (isLeanForward()) {
            const perpX = -Math.sin(angle) * leanForce * BIKE_FRAME_LENGTH;
            const perpY = Math.cos(angle) * leanForce * BIKE_FRAME_LENGTH;
            b.fvx += perpX;
            b.fvy += perpY;
            b.rvx -= perpX;
            b.rvy -= perpY;
        }

        // Speed limit
        const speed = Math.sqrt(b.rvx * b.rvx + b.rvy * b.rvy);
        if (speed > MAX_SPEED) {
            b.rvx = (b.rvx / speed) * MAX_SPEED;
            b.rvy = (b.rvy / speed) * MAX_SPEED;
        }
        const fspeed = Math.sqrt(b.fvx * b.fvx + b.fvy * b.fvy);
        if (fspeed > MAX_SPEED) {
            b.fvx = (b.fvx / fspeed) * MAX_SPEED;
            b.fvy = (b.fvy / fspeed) * MAX_SPEED;
        }

        // Air friction
        b.rvx *= FRICTION;
        b.fvx *= FRICTION;

        // Integrate
        b.rx += b.rvx;
        b.ry += b.rvy;
        b.fx += b.fvx;
        b.fy += b.fvy;

        // Distance constraint (multiple iterations for stability)
        for (let i = 0; i < 5; i++) {
            enforceDistance(b);
        }

        // Terrain collision
        const rear = resolveWheelTerrain(b.rx, b.ry, b.rvx, b.rvy);
        b.rx = rear.x;
        b.ry = rear.y;
        b.rvx = rear.vx;
        b.rvy = rear.vy;
        b.rearOnGround = rear.onGround;

        const front = resolveWheelTerrain(b.fx, b.fy, b.fvx, b.fvy);
        b.fx = front.x;
        b.fy = front.y;
        b.fvx = front.vx;
        b.fvy = front.vy;
        b.frontOnGround = front.onGround;

        b.onGround = b.rearOnGround || b.frontOnGround;

        // Re-enforce distance after collision
        for (let i = 0; i < 3; i++) {
            enforceDistance(b);
        }

        // Update angle
        b.angle = Math.atan2(b.fy - b.ry, b.fx - b.rx);

        // Flip detection
        if (inAir) {
            let angleDiff = b.angle - b.lastAngle;
            // Normalize angle diff
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            b.totalRotation += angleDiff;
            b.wasInAir = true;
        } else {
            if (b.wasInAir && Math.abs(b.totalRotation) >= FLIP_THRESHOLD) {
                const flips = Math.floor(Math.abs(b.totalRotation) / (Math.PI * 2));
                if (flips > 0) {
                    flipBonus += flips * 2;
                    totalFlips += flips;
                    showFlipBonus(flips);
                }
            }
            b.totalRotation = 0;
            b.wasInAir = false;
        }
        b.lastAngle = b.angle;

        // Death check - head hitting ground
        const headX = (b.rx + b.fx) / 2 - Math.sin(b.angle) * 40;
        const headY = (b.ry + b.fy) / 2 + Math.cos(b.angle) * 40;
        const headGroundY = getTerrainYAtX(headX);

        // The rider's head is above the bike, check if angle is too extreme
        const normalizedAngle = ((b.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const isUpsideDown =
            normalizedAngle > Math.PI * 0.6 && normalizedAngle < Math.PI * 1.4;

        if (b.onGround && isUpsideDown) {
            killBike();
            return;
        }

        // Fall off map
        if (b.ry > 1500 || b.fy > 1500) {
            killBike();
            return;
        }

        // Obstacle collision
        checkObstacleCollisions();

        // Checkpoint
        const level = levels[currentLevel];
        if (level.checkpoints) {
            for (const cpX of level.checkpoints) {
                if ((b.rx + b.fx) / 2 > cpX && lastCheckpointX < cpX) {
                    lastCheckpointX = cpX;
                    checkpointTimer = timer;
                }
            }
        }

        // Finish line
        if ((b.rx + b.fx) / 2 > level.finishX) {
            completeLevel();
        }
    }

    function killBike() {
        if (bike.dead) return;
        bike.dead = true;
        deathCount++;
        addParticles(
            (bike.rx + bike.fx) / 2,
            (bike.ry + bike.fy) / 2,
            "#ff4444",
            30,
            8
        );
        addParticles(
            (bike.rx + bike.fx) / 2,
            (bike.ry + bike.fy) / 2,
            "#ffaa00",
            20,
            6
        );
        gameState = "dead";
        document.getElementById("death-screen").classList.remove("hidden");
        setTimeout(() => {
            if (gameState === "dead") restartLevel();
        }, 1500);
    }

    function checkObstacleCollisions() {
        const level = levels[currentLevel];
        const bx = (bike.rx + bike.fx) / 2;
        const by = (bike.ry + bike.fy) / 2;

        level.obstacles.forEach((obs) => {
            if (obs.destroyed) return;

            let hit = false;
            if (obs.type === "spike" || obs.type === "tnt") {
                hit = checkBoxCollision(bx, by, 25, obs);
            } else if (obs.type === "saw") {
                const dx = bx - obs.x;
                const dy = by - obs.y;
                hit = Math.sqrt(dx * dx + dy * dy) < obs.r + 20;
            } else if (obs.type === "boost") {
                if (checkBoxCollision(bx, by, 20, obs)) {
                    // Speed boost!
                    const angle = bike.angle;
                    bike.rvx += Math.cos(angle) * 5;
                    bike.fvx += Math.cos(angle) * 5;
                    bike.rvy -= 3;
                    bike.fvy -= 3;
                    addParticles(obs.x + obs.w / 2, obs.y, "#00ffff", 10, 5);
                    obs.destroyed = true;
                    return;
                }
            } else if (obs.type === "ramp") {
                // Ramps just modify terrain - visual only, not deadly
                return;
            }

            if (hit) {
                if (obs.type === "tnt") {
                    addParticles(obs.x, obs.y, "#ff4400", 40, 10);
                    addParticles(obs.x, obs.y, "#ffcc00", 30, 8);
                    obs.destroyed = true;
                }
                killBike();
            }
        });
    }

    function checkBoxCollision(cx, cy, r, obs) {
        const closestX = Math.max(obs.x, Math.min(cx, obs.x + (obs.w || 0)));
        const closestY = Math.max(obs.y, Math.min(cy, obs.y + (obs.h || 0)));
        const dx = cx - closestX;
        const dy = cy - closestY;
        return dx * dx + dy * dy < r * r;
    }

    // ---- Flip Bonus UI ----
    function showFlipBonus(flips) {
        const el = document.getElementById("flip-bonus");
        el.textContent = flips > 1 ? `${flips}x FLIP! -${flips * 2}s` : "FLIP! -2s";
        el.classList.remove("hidden");
        el.style.animation = "none";
        el.offsetHeight; // trigger reflow
        el.style.animation = "flipBonus 1s ease forwards";
        setTimeout(() => el.classList.add("hidden"), 1000);
    }

    // ---- Level Management ----
    function startLevel(idx) {
        currentLevel = idx;
        const level = levels[idx];
        bike = createBike(level.spawnX, level.spawnY - 50);
        timer = 0;
        flipBonus = 0;
        totalFlips = 0;
        deathCount = 0;
        lastCheckpointX = level.spawnX;
        checkpointTimer = 0;
        particles = [];
        camera.x = level.spawnX - canvas.width / 2;
        camera.y = level.spawnY - canvas.height / 2;

        // Reset obstacles
        level.obstacles.forEach((o) => (o.destroyed = false));

        gameState = "playing";
        hideAllScreens();
        document.getElementById("hud").classList.remove("hidden");
        document.getElementById("level-name").textContent = level.name;

        if (isMobile) mobileControls.classList.remove("hidden");
    }

    function restartLevel() {
        const level = levels[currentLevel];
        // Respawn at last checkpoint
        let spawnX = level.spawnX;
        let spawnY = level.spawnY - 50;

        if (lastCheckpointX > level.spawnX) {
            spawnX = lastCheckpointX;
            spawnY = getTerrainYAtX(lastCheckpointX) - 50;
        }

        bike = createBike(spawnX, spawnY);
        timer = checkpointTimer;

        // Reset obstacles after checkpoint
        level.obstacles.forEach((o) => {
            if (o.x > lastCheckpointX - 200) o.destroyed = false;
        });

        particles = [];
        gameState = "playing";
        document.getElementById("death-screen").classList.add("hidden");
    }

    function completeLevel() {
        gameState = "complete";
        const finalTime = Math.max(0, timer / 60 - flipBonus);
        const level = levels[currentLevel];

        // Calculate stars
        let stars = 0;
        if (finalTime <= level.starTimes[0]) stars = 3;
        else if (finalTime <= level.starTimes[1]) stars = 2;
        else if (finalTime <= level.starTimes[2]) stars = 1;

        // Save progress
        const key = `level_${currentLevel}`;
        if (!bestTimes[key] || finalTime < bestTimes[key]) {
            bestTimes[key] = finalTime;
        }
        if (!levelStars[key] || stars > levelStars[key]) {
            levelStars[key] = stars;
        }
        if (currentLevel + 1 >= unlockedLevels) {
            unlockedLevels = Math.min(currentLevel + 2, levels.length);
        }

        localStorage.setItem("motoX3M_bestTimes", JSON.stringify(bestTimes));
        localStorage.setItem("motoX3M_stars", JSON.stringify(levelStars));
        localStorage.setItem("motoX3M_unlocked", unlockedLevels.toString());

        // Show complete screen
        hideAllScreens();
        const screen = document.getElementById("complete-screen");
        screen.classList.remove("hidden");

        // Stars display
        const starsEl = document.getElementById("stars-display");
        starsEl.innerHTML = "";
        for (let i = 0; i < 3; i++) {
            const span = document.createElement("span");
            span.className = "star" + (i < stars ? " earned" : "");
            span.textContent = "\u2605";
            starsEl.appendChild(span);
        }

        document.getElementById("final-time").textContent = formatTime(finalTime * 60);
        document.getElementById("flip-count").textContent = `Flips: ${totalFlips} | Mortes: ${deathCount} | Bonus: -${flipBonus}s`;
    }

    // ---- Rendering ----
    function drawBackground() {
        const level = levels[currentLevel];
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, level.bgColor1);
        grad.addColorStop(1, level.bgColor2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Parallax mountains
        ctx.fillStyle = "rgba(255,255,255,0.03)";
        for (let i = 0; i < 5; i++) {
            const mx = (i * 400 - camera.x * 0.1) % (canvas.width + 400) - 200;
            const mh = 150 + i * 30;
            ctx.beginPath();
            ctx.moveTo(mx, canvas.height * 0.6);
            ctx.lineTo(mx + 200, canvas.height * 0.6 - mh);
            ctx.lineTo(mx + 400, canvas.height * 0.6);
            ctx.fill();
        }

        // Stars/dots in sky
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        for (let i = 0; i < 50; i++) {
            const sx = ((i * 137.5 + 50 - camera.x * 0.02) % (canvas.width + 100)) - 50;
            const sy = ((i * 97.3 + 30) % (canvas.height * 0.5));
            ctx.fillRect(sx, sy, 1.5, 1.5);
        }
    }

    function drawTerrain() {
        const level = levels[currentLevel];
        const terrain = level.terrain;

        // Draw filled terrain
        ctx.beginPath();
        ctx.moveTo(terrain[0].x - camera.x, terrain[0].y - camera.y);

        for (let i = 1; i < terrain.length; i++) {
            ctx.lineTo(terrain[i].x - camera.x, terrain[i].y - camera.y);
        }

        // Close bottom
        ctx.lineTo(terrain[terrain.length - 1].x - camera.x, 2000 - camera.y);
        ctx.lineTo(terrain[0].x - camera.x, 2000 - camera.y);
        ctx.closePath();

        // Dirt fill
        const dirtGrad = ctx.createLinearGradient(0, 300 - camera.y, 0, 800 - camera.y);
        dirtGrad.addColorStop(0, level.groundColor);
        dirtGrad.addColorStop(0.3, level.dirtColor);
        dirtGrad.addColorStop(1, "#000");
        ctx.fillStyle = dirtGrad;
        ctx.fill();

        // Grass/surface line
        ctx.beginPath();
        ctx.moveTo(terrain[0].x - camera.x, terrain[0].y - camera.y);
        for (let i = 1; i < terrain.length; i++) {
            ctx.lineTo(terrain[i].x - camera.x, terrain[i].y - camera.y);
        }
        ctx.strokeStyle = "#4a8c2a";
        ctx.lineWidth = 4;
        ctx.stroke();

        // Top grass highlight
        ctx.strokeStyle = "rgba(100, 200, 50, 0.3)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < terrain.length; i++) {
            const tx = terrain[i].x - camera.x;
            const ty = terrain[i].y - camera.y - 2;
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
        }
        ctx.stroke();
    }

    function drawObstacles() {
        const level = levels[currentLevel];
        const t = Date.now() / 1000;

        level.obstacles.forEach((obs) => {
            if (obs.destroyed) return;
            const ox = obs.x - camera.x;
            const oy = obs.y - camera.y;

            switch (obs.type) {
                case "spike":
                    ctx.fillStyle = "#aaa";
                    ctx.strokeStyle = "#666";
                    ctx.lineWidth = 2;
                    const spikes = Math.floor((obs.w || 40) / 12);
                    for (let i = 0; i < spikes; i++) {
                        ctx.beginPath();
                        const sx = ox + i * 12;
                        ctx.moveTo(sx, oy + (obs.h || 30));
                        ctx.lineTo(sx + 6, oy);
                        ctx.lineTo(sx + 12, oy + (obs.h || 30));
                        ctx.closePath();
                        ctx.fill();
                        ctx.stroke();
                    }
                    break;

                case "tnt":
                    // Barrel
                    ctx.fillStyle = "#cc2200";
                    ctx.fillRect(ox, oy, obs.w, obs.h);
                    ctx.strokeStyle = "#881100";
                    ctx.lineWidth = 2;
                    ctx.strokeRect(ox, oy, obs.w, obs.h);
                    // TNT label
                    ctx.fillStyle = "#fff";
                    ctx.font = "bold 12px Arial";
                    ctx.textAlign = "center";
                    ctx.fillText("TNT", ox + obs.w / 2, oy + obs.h / 2 + 4);
                    // Fuse
                    ctx.strokeStyle = "#ffaa00";
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(ox + obs.w / 2, oy);
                    ctx.quadraticCurveTo(
                        ox + obs.w / 2 + 10,
                        oy - 15,
                        ox + obs.w / 2 + 5,
                        oy - 20
                    );
                    ctx.stroke();
                    // Spark
                    const sparkSize = 3 + Math.sin(t * 10) * 2;
                    ctx.fillStyle = "#ffff00";
                    ctx.beginPath();
                    ctx.arc(
                        ox + obs.w / 2 + 5,
                        oy - 20,
                        sparkSize,
                        0,
                        Math.PI * 2
                    );
                    ctx.fill();
                    break;

                case "saw":
                    ctx.save();
                    ctx.translate(ox, oy);
                    ctx.rotate(t * 5);
                    // Saw blade
                    ctx.fillStyle = "#888";
                    ctx.beginPath();
                    const teeth = 12;
                    for (let i = 0; i < teeth; i++) {
                        const a1 = ((i * 2) / (teeth * 2)) * Math.PI * 2;
                        const a2 = ((i * 2 + 1) / (teeth * 2)) * Math.PI * 2;
                        const r1 = obs.r;
                        const r2 = obs.r * 0.75;
                        if (i === 0) ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
                        else ctx.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
                        ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2);
                    }
                    ctx.closePath();
                    ctx.fill();
                    // Center
                    ctx.fillStyle = "#555";
                    ctx.beginPath();
                    ctx.arc(0, 0, obs.r * 0.3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                    break;

                case "ramp":
                    ctx.fillStyle = "#d4a437";
                    ctx.beginPath();
                    ctx.moveTo(ox, oy);
                    ctx.lineTo(ox + obs.w, oy);
                    ctx.lineTo(ox, oy - obs.h);
                    ctx.closePath();
                    ctx.fill();
                    ctx.strokeStyle = "#b8891a";
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    // Stripes
                    ctx.strokeStyle = "rgba(255,255,255,0.2)";
                    for (let i = 1; i < 4; i++) {
                        const t2 = i / 4;
                        ctx.beginPath();
                        ctx.moveTo(ox + obs.w * t2, oy);
                        ctx.lineTo(ox, oy - obs.h * t2);
                        ctx.stroke();
                    }
                    break;

                case "boost":
                    const pulse = 0.5 + Math.sin(t * 6) * 0.3;
                    ctx.fillStyle = `rgba(0, 255, 255, ${pulse})`;
                    ctx.fillRect(ox, oy, obs.w, obs.h);
                    // Arrows
                    ctx.fillStyle = "#fff";
                    ctx.font = "bold 14px Arial";
                    ctx.textAlign = "center";
                    ctx.fillText(">>>", ox + obs.w / 2, oy + obs.h / 2 + 5);
                    // Glow
                    ctx.shadowColor = "#00ffff";
                    ctx.shadowBlur = 15;
                    ctx.strokeStyle = "#00ffff";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(ox, oy, obs.w, obs.h);
                    ctx.shadowBlur = 0;
                    break;
            }
        });
    }

    function drawCheckpoints() {
        const level = levels[currentLevel];
        if (!level.checkpoints) return;

        level.checkpoints.forEach((cpX) => {
            const cx = cpX - camera.x;
            const cy = getTerrainYAtX(cpX) - camera.y;
            const passed = lastCheckpointX >= cpX;

            ctx.strokeStyle = passed ? "#00ff00" : "#ffaa00";
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, cy - 80);
            ctx.stroke();
            ctx.setLineDash([]);

            // Flag
            ctx.fillStyle = passed ? "#00ff00" : "#ffaa00";
            ctx.beginPath();
            ctx.moveTo(cx, cy - 80);
            ctx.lineTo(cx + 25, cy - 70);
            ctx.lineTo(cx, cy - 60);
            ctx.fill();
        });
    }

    function drawFinishLine() {
        const level = levels[currentLevel];
        const fx = level.finishX - camera.x;
        const fy = getTerrainYAtX(level.finishX) - camera.y;

        // Checkered flag pattern
        const flagW = 30;
        const flagH = 80;
        const cellSize = 10;

        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - flagH - 20);
        ctx.stroke();

        for (let r = 0; r < flagH / cellSize; r++) {
            for (let c = 0; c < flagW / cellSize; c++) {
                ctx.fillStyle = (r + c) % 2 === 0 ? "#fff" : "#000";
                ctx.fillRect(
                    fx + c * cellSize,
                    fy - flagH - 20 + r * cellSize,
                    cellSize,
                    cellSize
                );
            }
        }

        // "CHEGADA" text
        ctx.fillStyle = "#f7c948";
        ctx.font = "bold 16px Arial";
        ctx.textAlign = "center";
        ctx.fillText("CHEGADA", fx + flagW / 2, fy - flagH - 30);
    }

    function drawBike() {
        if (!bike) return;
        const b = bike;

        ctx.save();

        const cx = (b.rx + b.fx) / 2 - camera.x;
        const cy = (b.ry + b.fy) / 2 - camera.y;
        const angle = b.angle;

        // Wheels
        const rwx = b.rx - camera.x;
        const rwy = b.ry - camera.y;
        const fwx = b.fx - camera.x;
        const fwy = b.fy - camera.y;

        // Wheel rotation
        const wheelRot = (Date.now() / 1000) * b.wheelSpeed * 2;

        // Rear wheel
        drawWheel(rwx, rwy, BIKE_WHEEL_RADIUS, wheelRot);
        // Front wheel
        drawWheel(fwx, fwy, BIKE_WHEEL_RADIUS, wheelRot);

        // Bike frame
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);

        // Chassis
        ctx.strokeStyle = "#ff4444";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-BIKE_FRAME_LENGTH / 2, 0);
        ctx.lineTo(-BIKE_FRAME_LENGTH / 4, -15);
        ctx.lineTo(BIKE_FRAME_LENGTH / 4, -15);
        ctx.lineTo(BIKE_FRAME_LENGTH / 2, 0);
        ctx.stroke();

        // Engine block
        ctx.fillStyle = "#333";
        ctx.fillRect(-10, -12, 20, 12);

        // Seat
        ctx.fillStyle = "#222";
        ctx.fillRect(-15, -20, 20, 5);

        // Exhaust
        ctx.strokeStyle = "#666";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-BIKE_FRAME_LENGTH / 2 + 5, 5);
        ctx.lineTo(-BIKE_FRAME_LENGTH / 2 - 5, 10);
        ctx.stroke();

        // Handlebar
        ctx.strokeStyle = "#aaa";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(BIKE_FRAME_LENGTH / 4, -15);
        ctx.lineTo(BIKE_FRAME_LENGTH / 4 + 5, -25);
        ctx.stroke();

        // Headlight
        ctx.fillStyle = "#ffff88";
        ctx.beginPath();
        ctx.arc(BIKE_FRAME_LENGTH / 2, -3, 4, 0, Math.PI * 2);
        ctx.fill();

        // Rider
        drawRider(angle);

        ctx.restore();
        ctx.restore();
    }

    function drawWheel(x, y, r, rotation) {
        // Tire
        ctx.strokeStyle = "#333";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();

        // Rim
        ctx.fillStyle = "#666";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
        ctx.fill();

        // Spokes
        ctx.strokeStyle = "#888";
        ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
            const a = rotation + (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
            ctx.stroke();
        }

        // Hub
        ctx.fillStyle = "#aaa";
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawRider() {
        // Body (sitting position)
        ctx.fillStyle = "#2266cc";
        // Torso
        ctx.fillRect(-8, -42, 16, 22);

        // Head
        ctx.fillStyle = "#ff6b35"; // Helmet
        ctx.beginPath();
        ctx.arc(0, -50, 10, 0, Math.PI * 2);
        ctx.fill();
        // Visor
        ctx.fillStyle = "#222";
        ctx.beginPath();
        ctx.arc(3, -49, 5, -0.5, 0.8);
        ctx.fill();

        // Arms
        ctx.strokeStyle = "#2266cc";
        ctx.lineWidth = 4;
        // Left arm to handlebar
        ctx.beginPath();
        ctx.moveTo(5, -35);
        ctx.lineTo(BIKE_FRAME_LENGTH / 4 + 3, -23);
        ctx.stroke();
        // Right arm
        ctx.beginPath();
        ctx.moveTo(-5, -35);
        ctx.lineTo(-10, -25);
        ctx.stroke();

        // Legs
        ctx.strokeStyle = "#1a1a4e";
        ctx.lineWidth = 5;
        // Right leg
        ctx.beginPath();
        ctx.moveTo(-3, -20);
        ctx.lineTo(-15, -8);
        ctx.lineTo(-BIKE_FRAME_LENGTH / 2 + 5, 0);
        ctx.stroke();
        // Left leg
        ctx.beginPath();
        ctx.moveTo(3, -20);
        ctx.lineTo(5, -5);
        ctx.stroke();

        // Boots
        ctx.fillStyle = "#333";
        ctx.fillRect(-BIKE_FRAME_LENGTH / 2 + 2, -3, 10, 6);
    }

    function drawDeadBike() {
        if (!bike || !bike.dead) return;
        // Draw scattered parts
        const cx = (bike.rx + bike.fx) / 2 - camera.x;
        const cy = (bike.ry + bike.fy) / 2 - camera.y;

        ctx.globalAlpha = 0.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(bike.angle + Math.sin(Date.now() / 200) * 0.2);

        // Broken frame
        ctx.strokeStyle = "#ff4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.lineTo(0, -10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(5, -5);
        ctx.lineTo(20, 5);
        ctx.stroke();

        ctx.restore();
        ctx.globalAlpha = 1;
    }

    // ---- Timer ----
    function formatTime(frames) {
        const totalSeconds = frames / 60;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = Math.floor(totalSeconds % 60);
        const hundredths = Math.floor((totalSeconds * 100) % 100);
        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
    }

    function updateHUD() {
        const adjusted = Math.max(0, timer - flipBonus * 60);
        document.getElementById("timer").textContent = formatTime(adjusted);
    }

    // ---- UI ----
    function hideAllScreens() {
        document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
        document.getElementById("hud").classList.add("hidden");
        if (!isMobile) mobileControls.classList.add("hidden");
    }

    function showMenu() {
        gameState = "menu";
        hideAllScreens();
        document.getElementById("menu-screen").classList.remove("hidden");
    }

    function showLevelSelect() {
        gameState = "levelSelect";
        hideAllScreens();
        document.getElementById("level-screen").classList.remove("hidden");

        const grid = document.getElementById("level-grid");
        grid.innerHTML = "";

        levels.forEach((level, idx) => {
            const card = document.createElement("div");
            card.className = "level-card" + (idx >= unlockedLevels ? " locked" : "");

            if (idx < unlockedLevels) {
                const stars = levelStars[`level_${idx}`] || 0;
                card.innerHTML = `
                    <div class="level-num">${idx + 1}</div>
                    <div class="level-stars">${"\u2605".repeat(stars)}${"\u2606".repeat(3 - stars)}</div>
                `;
                card.addEventListener("click", () => startLevel(idx));
            } else {
                card.innerHTML = `
                    <div class="level-num">${idx + 1}</div>
                    <div class="lock-icon">\uD83D\uDD12</div>
                `;
            }

            grid.appendChild(card);
        });
    }

    // ---- Button Events ----
    document.getElementById("play-btn").addEventListener("click", showLevelSelect);
    document.getElementById("back-menu-btn").addEventListener("click", showMenu);
    document.getElementById("next-level-btn").addEventListener("click", () => {
        if (currentLevel + 1 < levels.length) {
            startLevel(currentLevel + 1);
        } else {
            showLevelSelect();
        }
    });
    document.getElementById("retry-btn").addEventListener("click", () => {
        lastCheckpointX = levels[currentLevel].spawnX;
        checkpointTimer = 0;
        startLevel(currentLevel);
    });
    document.getElementById("levels-btn").addEventListener("click", showLevelSelect);

    // Touch to restart on death
    canvas.addEventListener("touchstart", () => {
        if (gameState === "dead") restartLevel();
    });

    // R to restart
    window.addEventListener("keydown", (e) => {
        if (e.key.toLowerCase() === "r" && (gameState === "playing" || gameState === "dead")) {
            lastCheckpointX = levels[currentLevel].spawnX;
            checkpointTimer = 0;
            startLevel(currentLevel);
        }
    });

    // ---- Main Game Loop ----
    function gameLoop() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (gameState === "playing") {
            timer++;
            updateBike();
            updateCamera();
            updateParticles();

            drawBackground();
            drawTerrain();
            drawObstacles();
            drawCheckpoints();
            drawFinishLine();
            drawParticles();
            if (bike && !bike.dead) {
                drawBike();
            } else {
                drawDeadBike();
            }
            drawParticles();
            updateHUD();
        } else if (gameState === "dead") {
            updateCamera();
            updateParticles();

            drawBackground();
            drawTerrain();
            drawObstacles();
            drawCheckpoints();
            drawFinishLine();
            drawDeadBike();
            drawParticles();
        } else if (gameState === "menu" || gameState === "levelSelect") {
            // Animated background for menus
            drawMenuBackground();
        }

        requestAnimationFrame(gameLoop);
    }

    function drawMenuBackground() {
        const t = Date.now() / 1000;
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, "#1a1a2e");
        grad.addColorStop(1, "#16213e");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Animated lines
        ctx.strokeStyle = "rgba(255, 107, 53, 0.1)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
            const y = ((t * 30 + i * 80) % (canvas.height + 200)) - 100;
            ctx.beginPath();
            ctx.moveTo(0, y);
            for (let x = 0; x < canvas.width; x += 20) {
                ctx.lineTo(x, y + Math.sin((x + t * 100) * 0.01 + i) * 20);
            }
            ctx.stroke();
        }

        // Floating particles
        ctx.fillStyle = "rgba(255, 107, 53, 0.3)";
        for (let i = 0; i < 30; i++) {
            const px = ((t * 20 + i * 100) % (canvas.width + 50)) - 25;
            const py = ((i * 73.7 + Math.sin(t + i) * 30) % canvas.height);
            ctx.beginPath();
            ctx.arc(px, py, 2 + Math.sin(t + i) * 1, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // ---- Initialize ----
    setupMobileControls();
    showMenu();
    gameLoop();
})();
