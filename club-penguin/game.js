// ============================================================
// Club Penguin JS - Game Engine
// ============================================================

const Game = (() => {
  // --- State ---
  const state = {
    player: {
      name: '',
      color: '#1e90ff',
      x: 400,
      y: 350,
      targetX: 400,
      targetY: 350,
      speed: 3,
      coins: 100,
      items: [],
      direction: 'down',
      moving: false,
      frame: 0,
      hat: null,
      scarf: null,
    },
    currentRoom: 'town',
    chatMessages: [],
    chatInput: '',
    npcs: [],
    showShop: false,
    showInventory: false,
    showMiniGame: false,
    miniGameType: null,
    miniGameState: {},
    particles: [],
    snowflakes: [],
    lastTime: 0,
    keys: {},
  };

  // --- Rooms ---
  const rooms = {
    town: {
      name: 'Cidade',
      bg: '#87CEEB',
      ground: '#f0f0f0',
      groundY: 300,
      objects: [
        { type: 'building', x: 80, y: 160, w: 160, h: 140, color: '#e74c3c', label: 'Loja', door: 'shop' },
        { type: 'building', x: 320, y: 140, w: 180, h: 160, color: '#3498db', label: 'Dojo', door: 'dojo' },
        { type: 'building', x: 580, y: 170, w: 150, h: 130, color: '#2ecc71', label: 'Pizza', door: 'pizza' },
        { type: 'sign', x: 50, y: 280, text: 'Praia >' },
        { type: 'sign', x: 720, y: 280, text: '< Montanha' },
        { type: 'tree', x: 260, y: 220 },
        { type: 'tree', x: 530, y: 200 },
        { type: 'lamp', x: 460, y: 240 },
      ],
      exits: [
        { x: 0, y: 300, w: 50, h: 200, to: 'beach', spawnX: 750, spawnY: 380 },
        { x: 750, y: 300, w: 50, h: 200, to: 'mountain', spawnX: 50, spawnY: 380 },
      ],
      npcs: [
        { name: 'Tio Artico', x: 450, y: 340, color: '#e67e22', dialog: 'Bem-vindo ao Club Penguin! Explore a ilha e divirta-se!' },
      ],
    },
    beach: {
      name: 'Praia',
      bg: '#87CEEB',
      ground: '#f4d03f',
      groundY: 320,
      objects: [
        { type: 'umbrella', x: 150, y: 280 },
        { type: 'umbrella', x: 400, y: 290 },
        { type: 'surfboard', x: 600, y: 300 },
        { type: 'water', x: 0, y: 420, w: 800, h: 80 },
        { type: 'sign', x: 720, y: 300, text: '< Cidade' },
      ],
      exits: [
        { x: 750, y: 300, w: 50, h: 200, to: 'town', spawnX: 50, spawnY: 370 },
      ],
      npcs: [
        { name: 'Surfista', x: 550, y: 360, color: '#f39c12', dialog: 'Quer jogar Pesca no Gelo? Clique em mim!' , miniGame: 'fishing' },
      ],
    },
    mountain: {
      name: 'Montanha',
      bg: '#b0c4de',
      ground: '#ffffff',
      groundY: 280,
      objects: [
        { type: 'mountain_bg', x: 200, y: 50 },
        { type: 'tree', x: 100, y: 230 },
        { type: 'tree', x: 300, y: 210 },
        { type: 'tree', x: 500, y: 220 },
        { type: 'tree', x: 650, y: 240 },
        { type: 'igloo', x: 550, y: 200 },
        { type: 'sign', x: 50, y: 260, text: 'Cidade >' },
      ],
      exits: [
        { x: 0, y: 280, w: 50, h: 220, to: 'town', spawnX: 700, spawnY: 370 },
      ],
      npcs: [
        { name: 'Sensei', x: 350, y: 330, color: '#8e44ad', dialog: 'Treine suas habilidades! Jogue o Mini-Game de Memória!', miniGame: 'memory' },
      ],
    },
    dojo: {
      name: 'Dojo',
      bg: '#8B4513',
      ground: '#D2691E',
      groundY: 300,
      objects: [
        { type: 'mat', x: 300, y: 340, w: 200, h: 100 },
        { type: 'scroll', x: 100, y: 150 },
        { type: 'scroll', x: 650, y: 150 },
        { type: 'lantern', x: 50, y: 120 },
        { type: 'lantern', x: 720, y: 120 },
      ],
      exits: [
        { x: 350, y: 460, w: 100, h: 40, to: 'town', spawnX: 400, spawnY: 370, label: 'Sair' },
      ],
      npcs: [
        { name: 'Mestre', x: 400, y: 320, color: '#c0392b', dialog: 'Jogue Pedra, Papel, Tesoura para ganhar moedas!', miniGame: 'rps' },
      ],
    },
    pizza: {
      name: 'Pizzaria',
      bg: '#F5DEB3',
      ground: '#DEB887',
      groundY: 300,
      objects: [
        { type: 'counter', x: 200, y: 250, w: 400, h: 50 },
        { type: 'oven', x: 350, y: 160 },
        { type: 'table', x: 100, y: 380 },
        { type: 'table', x: 600, y: 380 },
      ],
      exits: [
        { x: 350, y: 460, w: 100, h: 40, to: 'town', spawnX: 630, spawnY: 370, label: 'Sair' },
      ],
      npcs: [
        { name: 'Chef', x: 400, y: 330, color: '#e74c3c', dialog: 'Bem-vindo à Pizzaria! Pegue uma fatia de pizza grátis!', giveItem: 'pizza' },
      ],
    },
  };

  // --- Shop Items ---
  const shopItems = [
    { id: 'hat_red', name: 'Chapéu Vermelho', price: 50, type: 'hat', color: '#e74c3c' },
    { id: 'hat_blue', name: 'Chapéu Azul', price: 50, type: 'hat', color: '#3498db' },
    { id: 'hat_green', name: 'Chapéu Verde', price: 50, type: 'hat', color: '#2ecc71' },
    { id: 'hat_gold', name: 'Coroa Dourada', price: 200, type: 'hat', color: '#f1c40f' },
    { id: 'scarf_red', name: 'Cachecol Vermelho', price: 30, type: 'scarf', color: '#e74c3c' },
    { id: 'scarf_blue', name: 'Cachecol Azul', price: 30, type: 'scarf', color: '#3498db' },
    { id: 'scarf_purple', name: 'Cachecol Roxo', price: 30, type: 'scarf', color: '#9b59b6' },
  ];

  // --- Penguin Colors ---
  const penguinColors = [
    '#1e90ff', '#e74c3c', '#2ecc71', '#f1c40f', '#9b59b6',
    '#e67e22', '#1abc9c', '#e91e63', '#00bcd4', '#ff5722',
    '#795548', '#607d8b', '#000000', '#ffffff',
  ];

  // --- Canvas ---
  let canvas, ctx;

  // --- Init ---
  function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    canvas.width = 800;
    canvas.height = 500;

    // Generate snowflakes
    for (let i = 0; i < 50; i++) {
      state.snowflakes.push({
        x: Math.random() * 800,
        y: Math.random() * 500,
        r: Math.random() * 3 + 1,
        speed: Math.random() * 1 + 0.5,
        wind: Math.random() * 0.5 - 0.25,
      });
    }

    setupEvents();
    showStartScreen();
  }

  // --- Start Screen ---
  function showStartScreen() {
    const startDiv = document.getElementById('startScreen');
    startDiv.style.display = 'flex';
    document.getElementById('startBtn').onclick = () => {
      const nameInput = document.getElementById('nameInput').value.trim();
      if (!nameInput) { alert('Digite seu nome!'); return; }
      state.player.name = nameInput;
      startDiv.style.display = 'none';
      document.getElementById('gameUI').style.display = 'block';
      requestAnimationFrame(gameLoop);
    };

    // Color picker
    const colorGrid = document.getElementById('colorGrid');
    colorGrid.innerHTML = '';
    penguinColors.forEach(c => {
      const swatch = document.createElement('div');
      swatch.className = 'color-swatch';
      swatch.style.backgroundColor = c;
      if (c === state.player.color) swatch.classList.add('selected');
      swatch.onclick = () => {
        state.player.color = c;
        document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
        swatch.classList.add('selected');
        drawStartPenguin();
      };
      colorGrid.appendChild(swatch);
    });
    drawStartPenguin();
  }

  function drawStartPenguin() {
    const pc = document.getElementById('previewCanvas');
    const pctx = pc.getContext('2d');
    pc.width = 120;
    pc.height = 140;
    pctx.clearRect(0, 0, 120, 140);
    drawPenguin(pctx, 60, 80, state.player.color, 'down', 0, null, null, 1.5);
  }

  // --- Events ---
  function setupEvents() {
    // Keyboard
    window.addEventListener('keydown', e => {
      state.keys[e.key.toLowerCase()] = true;
      if (e.key === 'Enter' && !state.showMiniGame && !state.showShop && !state.showInventory) {
        const chatIn = document.getElementById('chatInput');
        if (document.activeElement === chatIn) {
          sendChat();
        } else {
          chatIn.focus();
        }
      }
    });
    window.addEventListener('keyup', e => {
      state.keys[e.key.toLowerCase()] = false;
    });

    // Click on canvas
    canvas.addEventListener('click', e => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      handleClick(mx, my);
    });

    // Chat
    document.getElementById('chatSendBtn').onclick = sendChat;

    // UI buttons
    document.getElementById('shopBtn').onclick = () => toggleShop();
    document.getElementById('inventoryBtn').onclick = () => toggleInventory();
    document.getElementById('mapBtn').onclick = () => toggleMap();
  }

  function handleClick(mx, my) {
    if (state.showShop || state.showInventory || state.showMiniGame) return;

    const room = rooms[state.currentRoom];

    // Check NPC click
    for (const npc of room.npcs || []) {
      const dist = Math.hypot(mx - npc.x, my - npc.y);
      if (dist < 40) {
        interactNPC(npc);
        return;
      }
    }

    // Check door click
    for (const obj of room.objects || []) {
      if (obj.door && mx > obj.x && mx < obj.x + obj.w && my > obj.y && my < obj.y + obj.h) {
        if (obj.door === 'shop') {
          toggleShop();
        } else if (rooms[obj.door]) {
          changeRoom(obj.door, 400, 380);
        }
        return;
      }
    }

    // Move player
    state.player.targetX = Math.max(20, Math.min(780, mx));
    state.player.targetY = Math.max(room.groundY, Math.min(480, my));
  }

  // --- NPC Interaction ---
  function interactNPC(npc) {
    addChat(npc.name, npc.dialog, npc.color);

    if (npc.miniGame) {
      setTimeout(() => startMiniGame(npc.miniGame), 500);
    }
    if (npc.giveItem && !state.player.items.includes(npc.giveItem)) {
      state.player.items.push(npc.giveItem);
      addChat('Sistema', `Você recebeu: ${npc.giveItem}!`, '#2ecc71');
    }
  }

  // --- Chat ---
  function sendChat() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if (!msg) return;
    addChat(state.player.name, msg, state.player.color);
    input.value = '';

    // Bot response
    if (msg.toLowerCase().includes('oi') || msg.toLowerCase().includes('olá')) {
      setTimeout(() => addChat('Bot', 'Olá! Bem-vindo ao Club Penguin!', '#95a5a6'), 1000);
    }
  }

  function addChat(name, msg, color) {
    state.chatMessages.push({ name, msg, color, time: Date.now() });
    if (state.chatMessages.length > 50) state.chatMessages.shift();
    updateChatUI();
  }

  function updateChatUI() {
    const chatDiv = document.getElementById('chatMessages');
    chatDiv.innerHTML = '';
    const recent = state.chatMessages.slice(-8);
    recent.forEach(m => {
      const div = document.createElement('div');
      div.className = 'chat-msg';
      div.innerHTML = `<span style="color:${m.color};font-weight:bold">${m.name}:</span> ${m.msg}`;
      chatDiv.appendChild(div);
    });
    chatDiv.scrollTop = chatDiv.scrollHeight;
  }

  // --- Room Change ---
  function changeRoom(roomId, spawnX, spawnY) {
    state.currentRoom = roomId;
    state.player.x = spawnX || 400;
    state.player.y = spawnY || 380;
    state.player.targetX = state.player.x;
    state.player.targetY = state.player.y;
    addChat('Sistema', `Você entrou: ${rooms[roomId].name}`, '#95a5a6');
    updateRoomLabel();
  }

  function updateRoomLabel() {
    document.getElementById('roomName').textContent = rooms[state.currentRoom].name;
    document.getElementById('coinCount').textContent = state.player.coins;
  }

  // --- Shop ---
  function toggleShop() {
    state.showShop = !state.showShop;
    const shopDiv = document.getElementById('shopPanel');
    if (state.showShop) {
      shopDiv.style.display = 'block';
      renderShop();
    } else {
      shopDiv.style.display = 'none';
    }
  }

  function renderShop() {
    const list = document.getElementById('shopList');
    list.innerHTML = '';
    shopItems.forEach(item => {
      const owned = state.player.items.includes(item.id);
      const div = document.createElement('div');
      div.className = 'shop-item' + (owned ? ' owned' : '');
      div.innerHTML = `
        <div class="item-preview" style="background:${item.color}"></div>
        <div class="item-info">
          <div class="item-name">${item.name}</div>
          <div class="item-price">${owned ? 'Comprado' : item.price + ' moedas'}</div>
        </div>
        ${owned ? '' : `<button class="buy-btn" data-id="${item.id}">Comprar</button>`}
      `;
      if (!owned) {
        div.querySelector('.buy-btn').onclick = () => buyItem(item);
      }
      list.appendChild(div);
    });
  }

  function buyItem(item) {
    if (state.player.coins >= item.price) {
      state.player.coins -= item.price;
      state.player.items.push(item.id);
      if (item.type === 'hat') state.player.hat = item;
      if (item.type === 'scarf') state.player.scarf = item;
      addChat('Sistema', `Você comprou: ${item.name}!`, '#2ecc71');
      renderShop();
      updateRoomLabel();
    } else {
      addChat('Sistema', 'Moedas insuficientes!', '#e74c3c');
    }
  }

  // --- Inventory ---
  function toggleInventory() {
    state.showInventory = !state.showInventory;
    const invDiv = document.getElementById('inventoryPanel');
    if (state.showInventory) {
      invDiv.style.display = 'block';
      renderInventory();
    } else {
      invDiv.style.display = 'none';
    }
  }

  function renderInventory() {
    const list = document.getElementById('inventoryList');
    list.innerHTML = '';
    if (state.player.items.length === 0) {
      list.innerHTML = '<p style="text-align:center;color:#95a5a6">Nenhum item ainda!</p>';
      return;
    }
    state.player.items.forEach(itemId => {
      const item = shopItems.find(i => i.id === itemId);
      if (!item) {
        // Special items like pizza
        const div = document.createElement('div');
        div.className = 'inv-item';
        div.innerHTML = `<span>${itemId}</span>`;
        list.appendChild(div);
        return;
      }
      const div = document.createElement('div');
      div.className = 'inv-item';
      const equipped = (item.type === 'hat' && state.player.hat && state.player.hat.id === item.id) ||
                       (item.type === 'scarf' && state.player.scarf && state.player.scarf.id === item.id);
      div.innerHTML = `
        <div class="item-preview" style="background:${item.color}"></div>
        <span>${item.name}</span>
        <button class="equip-btn">${equipped ? 'Desequipar' : 'Equipar'}</button>
      `;
      div.querySelector('.equip-btn').onclick = () => {
        if (equipped) {
          if (item.type === 'hat') state.player.hat = null;
          if (item.type === 'scarf') state.player.scarf = null;
        } else {
          if (item.type === 'hat') state.player.hat = item;
          if (item.type === 'scarf') state.player.scarf = item;
        }
        renderInventory();
      };
      list.appendChild(div);
    });
  }

  // --- Map ---
  function toggleMap() {
    const mapDiv = document.getElementById('mapPanel');
    if (mapDiv.style.display === 'block') {
      mapDiv.style.display = 'none';
      return;
    }
    mapDiv.style.display = 'block';
    const mapCanvas = document.getElementById('mapCanvas');
    const mctx = mapCanvas.getContext('2d');
    mapCanvas.width = 300;
    mapCanvas.height = 250;
    mctx.clearRect(0, 0, 300, 250);

    // Draw map
    mctx.fillStyle = '#87CEEB';
    mctx.fillRect(0, 0, 300, 250);

    // Island shape
    mctx.fillStyle = '#f0f0f0';
    mctx.beginPath();
    mctx.ellipse(150, 140, 130, 100, 0, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = '#3498db';
    mctx.lineWidth = 2;
    mctx.stroke();

    const mapRooms = [
      { id: 'beach', name: 'Praia', x: 50, y: 140 },
      { id: 'town', name: 'Cidade', x: 140, y: 120 },
      { id: 'mountain', name: 'Montanha', x: 230, y: 110 },
      { id: 'dojo', name: 'Dojo', x: 170, y: 70 },
      { id: 'pizza', name: 'Pizza', x: 200, y: 160 },
    ];

    mapRooms.forEach(r => {
      const isCurrent = r.id === state.currentRoom;
      mctx.fillStyle = isCurrent ? '#e74c3c' : '#2c3e50';
      mctx.beginPath();
      mctx.arc(r.x, r.y, isCurrent ? 10 : 7, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#2c3e50';
      mctx.font = '11px Arial';
      mctx.textAlign = 'center';
      mctx.fillText(r.name, r.x, r.y + 22);
    });

    // Click to teleport
    mapCanvas.onclick = (e) => {
      const rect = mapCanvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (mapCanvas.width / rect.width);
      const my = (e.clientY - rect.top) * (mapCanvas.height / rect.height);
      for (const r of mapRooms) {
        if (Math.hypot(mx - r.x, my - r.y) < 15) {
          changeRoom(r.id, 400, 380);
          mapDiv.style.display = 'none';
          break;
        }
      }
    };
  }

  // --- Mini Games ---
  function startMiniGame(type) {
    state.showMiniGame = true;
    state.miniGameType = type;
    const panel = document.getElementById('miniGamePanel');
    panel.style.display = 'block';

    if (type === 'fishing') startFishing();
    else if (type === 'memory') startMemory();
    else if (type === 'rps') startRPS();
  }

  function closeMiniGame() {
    if (state.miniGameState.timerId) {
      clearInterval(state.miniGameState.timerId);
    }
    if (state.miniGameState.animId) {
      cancelAnimationFrame(state.miniGameState.animId);
    }
    state.showMiniGame = false;
    state.miniGameType = null;
    state.miniGameState = {};
    document.getElementById('miniGamePanel').style.display = 'none';
    document.getElementById('miniGameContent').innerHTML = '';
  }

  // --- Fishing Mini Game ---
  function startFishing() {
    const content = document.getElementById('miniGameContent');
    document.getElementById('miniGameTitle').textContent = 'Pesca no Gelo';
    content.innerHTML = `
      <canvas id="fishCanvas" width="400" height="300" style="border-radius:8px;display:block;margin:0 auto;cursor:pointer"></canvas>
      <p style="text-align:center;margin-top:8px;color:#ecf0f1">Clique nos peixes para pescá-los! Tempo: <span id="fishTimer">30</span>s | Peixes: <span id="fishScore">0</span></p>
    `;
    const fc = document.getElementById('fishCanvas');
    const fctx = fc.getContext('2d');
    let fishList = [];
    let score = 0;
    let timer = 30;

    function spawnFish() {
      fishList.push({
        x: Math.random() * 360 + 20,
        y: Math.random() * 220 + 40,
        size: Math.random() * 15 + 10,
        speedX: (Math.random() - 0.5) * 2,
        speedY: (Math.random() - 0.5) * 1,
        color: ['#f39c12', '#e74c3c', '#3498db', '#2ecc71', '#9b59b6'][Math.floor(Math.random() * 5)],
      });
    }
    for (let i = 0; i < 5; i++) spawnFish();

    fc.onclick = (e) => {
      const rect = fc.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (fc.width / rect.width);
      const my = (e.clientY - rect.top) * (fc.height / rect.height);
      for (let i = fishList.length - 1; i >= 0; i--) {
        if (Math.hypot(mx - fishList[i].x, my - fishList[i].y) < fishList[i].size + 5) {
          fishList.splice(i, 1);
          score++;
          document.getElementById('fishScore').textContent = score;
          spawnFish();
          break;
        }
      }
    };

    const timerInt = setInterval(() => {
      timer--;
      const el = document.getElementById('fishTimer');
      if (el) el.textContent = timer;
      if (timer <= 0) {
        clearInterval(timerInt);
        cancelAnimationFrame(fishAnim);
        state.miniGameState = {};
        const coins = score * 5;
        state.player.coins += coins;
        updateRoomLabel();
        addChat('Sistema', `Pesca terminada! Você pescou ${score} peixes e ganhou ${coins} moedas!`, '#2ecc71');
        setTimeout(closeMiniGame, 1500);
      }
    }, 1000);

    state.miniGameState.timerId = timerInt;

    let fishAnim;
    function drawFish() {
      state.miniGameState.animId = fishAnim;
      fctx.fillStyle = '#1a5276';
      fctx.fillRect(0, 0, 400, 300);

      // Water effect
      for (let i = 0; i < 400; i += 30) {
        fctx.strokeStyle = 'rgba(255,255,255,0.1)';
        fctx.beginPath();
        fctx.moveTo(i, 0);
        fctx.bezierCurveTo(i + 10, 100, i - 10, 200, i + 5, 300);
        fctx.stroke();
      }

      fishList.forEach(f => {
        f.x += f.speedX;
        f.y += f.speedY;
        if (f.x < 10 || f.x > 390) f.speedX *= -1;
        if (f.y < 20 || f.y > 280) f.speedY *= -1;

        // Fish body
        fctx.fillStyle = f.color;
        fctx.beginPath();
        fctx.ellipse(f.x, f.y, f.size, f.size * 0.6, 0, 0, Math.PI * 2);
        fctx.fill();
        // Tail
        const tailDir = f.speedX > 0 ? -1 : 1;
        fctx.beginPath();
        fctx.moveTo(f.x + tailDir * f.size, f.y);
        fctx.lineTo(f.x + tailDir * (f.size + 8), f.y - 6);
        fctx.lineTo(f.x + tailDir * (f.size + 8), f.y + 6);
        fctx.closePath();
        fctx.fill();
        // Eye
        fctx.fillStyle = '#fff';
        fctx.beginPath();
        fctx.arc(f.x - tailDir * 4, f.y - 2, 3, 0, Math.PI * 2);
        fctx.fill();
        fctx.fillStyle = '#000';
        fctx.beginPath();
        fctx.arc(f.x - tailDir * 4, f.y - 2, 1.5, 0, Math.PI * 2);
        fctx.fill();
      });

      // Fishing line
      fctx.strokeStyle = '#ecf0f1';
      fctx.lineWidth = 1;
      fctx.beginPath();
      fctx.moveTo(200, 0);
      fctx.lineTo(200, 30);
      fctx.stroke();
      fctx.fillStyle = '#bdc3c7';
      fctx.beginPath();
      fctx.arc(200, 33, 4, 0, Math.PI * 2);
      fctx.fill();

      if (timer > 0) fishAnim = requestAnimationFrame(drawFish);
    }
    drawFish();
  }

  // --- Memory Mini Game ---
  function startMemory() {
    const content = document.getElementById('miniGameContent');
    document.getElementById('miniGameTitle').textContent = 'Jogo da Memória';
    const emojis = ['⭐', '❄', '🐟', '🎵', '💎', '🔥', '⚡', '🌊'];
    let cards = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    let revealed = new Array(16).fill(false);
    let matched = new Array(16).fill(false);
    let first = null;
    let moves = 0;
    let matchCount = 0;
    let locked = false;

    function renderCards() {
      content.innerHTML = `
        <div class="memory-grid">
          ${cards.map((c, i) => `
            <div class="memory-card ${revealed[i] || matched[i] ? 'revealed' : ''} ${matched[i] ? 'matched' : ''}" data-idx="${i}">
              ${revealed[i] || matched[i] ? c : '?'}
            </div>
          `).join('')}
        </div>
        <p style="text-align:center;color:#ecf0f1;margin-top:8px">Movimentos: ${moves} | Pares: ${matchCount}/8</p>
      `;
      content.querySelectorAll('.memory-card:not(.matched)').forEach(card => {
        card.onclick = () => {
          if (locked) return;
          const idx = parseInt(card.dataset.idx);
          if (revealed[idx] || matched[idx]) return;
          revealed[idx] = true;
          renderCards();

          if (first === null) {
            first = idx;
          } else {
            moves++;
            locked = true;
            if (cards[first] === cards[idx]) {
              matched[first] = true;
              matched[idx] = true;
              matchCount++;
              first = null;
              locked = false;
              renderCards();
              if (matchCount === 8) {
                const coins = Math.max(10, 80 - moves * 2);
                state.player.coins += coins;
                updateRoomLabel();
                addChat('Sistema', `Memória completa em ${moves} movimentos! Ganhou ${coins} moedas!`, '#2ecc71');
                setTimeout(closeMiniGame, 1500);
              }
            } else {
              setTimeout(() => {
                revealed[first] = false;
                revealed[idx] = false;
                first = null;
                locked = false;
                renderCards();
              }, 800);
            }
          }
        };
      });
    }
    renderCards();
  }

  // --- RPS Mini Game ---
  function startRPS() {
    const content = document.getElementById('miniGameContent');
    document.getElementById('miniGameTitle').textContent = 'Pedra, Papel, Tesoura';
    let playerScore = 0;
    let cpuScore = 0;
    const rounds = 5;
    let currentRound = 0;

    function renderRPS(result) {
      content.innerHTML = `
        <div style="text-align:center;color:#ecf0f1">
          <p>Rodada ${currentRound}/${rounds} | Você: ${playerScore} - CPU: ${cpuScore}</p>
          ${result ? `<p style="font-size:18px;margin:10px 0">${result}</p>` : ''}
          <div class="rps-choices">
            <button class="rps-btn" data-choice="pedra">🪨 Pedra</button>
            <button class="rps-btn" data-choice="papel">📄 Papel</button>
            <button class="rps-btn" data-choice="tesoura">✂ Tesoura</button>
          </div>
        </div>
      `;
      if (currentRound >= rounds) {
        const won = playerScore > cpuScore;
        const coins = won ? 30 : 5;
        state.player.coins += coins;
        updateRoomLabel();
        content.innerHTML = `
          <div style="text-align:center;color:#ecf0f1">
            <p style="font-size:20px;margin:20px 0">${won ? 'Você venceu!' : playerScore === cpuScore ? 'Empate!' : 'Você perdeu!'}</p>
            <p>Ganhou ${coins} moedas!</p>
          </div>
        `;
        addChat('Sistema', `${won ? 'Vitória' : 'Derrota'} no Pedra, Papel, Tesoura! +${coins} moedas`, won ? '#2ecc71' : '#e74c3c');
        setTimeout(closeMiniGame, 2000);
        return;
      }
      content.querySelectorAll('.rps-btn').forEach(btn => {
        btn.onclick = () => {
          const choice = btn.dataset.choice;
          const cpuChoices = ['pedra', 'papel', 'tesoura'];
          const cpu = cpuChoices[Math.floor(Math.random() * 3)];
          const icons = { pedra: '🪨', papel: '📄', tesoura: '✂' };
          currentRound++;
          let res;
          if (choice === cpu) {
            res = `${icons[choice]} vs ${icons[cpu]} - Empate!`;
          } else if (
            (choice === 'pedra' && cpu === 'tesoura') ||
            (choice === 'papel' && cpu === 'pedra') ||
            (choice === 'tesoura' && cpu === 'papel')
          ) {
            playerScore++;
            res = `${icons[choice]} vs ${icons[cpu]} - Você ganhou!`;
          } else {
            cpuScore++;
            res = `${icons[choice]} vs ${icons[cpu]} - CPU ganhou!`;
          }
          renderRPS(res);
        };
      });
    }
    renderRPS('');
  }

  // --- Game Loop ---
  function gameLoop(timestamp) {
    const dt = timestamp - state.lastTime;
    state.lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
  }

  // --- Update ---
  function update(dt) {
    const p = state.player;
    const room = rooms[state.currentRoom];

    // Keyboard movement
    let dx = 0, dy = 0;
    if (state.keys['w'] || state.keys['arrowup']) dy = -1;
    if (state.keys['s'] || state.keys['arrowdown']) dy = 1;
    if (state.keys['a'] || state.keys['arrowleft']) dx = -1;
    if (state.keys['d'] || state.keys['arrowright']) dx = 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      p.x += (dx / len) * p.speed;
      p.y += (dy / len) * p.speed;
      p.moving = true;
      p.targetX = p.x;
      p.targetY = p.y;

      if (Math.abs(dx) > Math.abs(dy)) {
        p.direction = dx > 0 ? 'right' : 'left';
      } else {
        p.direction = dy > 0 ? 'down' : 'up';
      }
    } else {
      // Mouse movement
      const distToTarget = Math.hypot(p.targetX - p.x, p.targetY - p.y);
      if (distToTarget > 3) {
        const angle = Math.atan2(p.targetY - p.y, p.targetX - p.x);
        p.x += Math.cos(angle) * p.speed;
        p.y += Math.sin(angle) * p.speed;
        p.moving = true;

        const adx = Math.abs(Math.cos(angle));
        const ady = Math.abs(Math.sin(angle));
        if (adx > ady) {
          p.direction = Math.cos(angle) > 0 ? 'right' : 'left';
        } else {
          p.direction = Math.sin(angle) > 0 ? 'down' : 'up';
        }
      } else {
        p.moving = false;
      }
    }

    // Bounds
    p.x = Math.max(20, Math.min(780, p.x));
    p.y = Math.max(room.groundY, Math.min(480, p.y));

    // Animation frame
    if (p.moving) {
      p.frame += 0.1;
    }

    // Check exits
    for (const exit of room.exits || []) {
      if (p.x > exit.x && p.x < exit.x + exit.w && p.y > exit.y && p.y < exit.y + exit.h) {
        changeRoom(exit.to, exit.spawnX, exit.spawnY);
        break;
      }
    }

    // Update snowflakes
    state.snowflakes.forEach(s => {
      s.y += s.speed;
      s.x += s.wind;
      if (s.y > 500) { s.y = -5; s.x = Math.random() * 800; }
      if (s.x > 800) s.x = 0;
      if (s.x < 0) s.x = 800;
    });

    // Update particles
    state.particles = state.particles.filter(p => p.life > 0);
    state.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      p.vy += 0.05;
    });

    updateRoomLabel();
  }

  // --- Draw ---
  function draw() {
    const room = rooms[state.currentRoom];

    // Background
    ctx.fillStyle = room.bg;
    ctx.fillRect(0, 0, 800, 500);

    // Sun/Moon
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.arc(700, 60, 30, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    drawCloud(ctx, 100, 50, 60);
    drawCloud(ctx, 350, 30, 50);
    drawCloud(ctx, 600, 60, 45);

    // Draw room objects
    drawRoomObjects(room);

    // Ground
    ctx.fillStyle = room.ground;
    ctx.fillRect(0, room.groundY, 800, 500 - room.groundY);

    // Ground texture
    if (room.ground === '#f0f0f0' || room.ground === '#ffffff') {
      // Snow texture
      ctx.fillStyle = 'rgba(200,220,240,0.3)';
      for (let i = 0; i < 800; i += 20) {
        ctx.beginPath();
        ctx.arc(i + Math.sin(i) * 5, room.groundY + 5, 10, 0, Math.PI);
        ctx.fill();
      }
    }

    // Draw exits
    for (const exit of room.exits || []) {
      if (exit.label) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(exit.x, exit.y, exit.w, exit.h);
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(exit.label, exit.x + exit.w / 2, exit.y + exit.h / 2 + 4);
      }
    }

    // Draw NPCs
    for (const npc of room.npcs || []) {
      drawPenguin(ctx, npc.x, npc.y, npc.color, 'down', 0, null, null, 1);
      // Name
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px Arial';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.strokeText(npc.name, npc.x, npc.y - 35);
      ctx.fillText(npc.name, npc.x, npc.y - 35);
    }

    // Draw player
    const p = state.player;
    drawPenguin(ctx, p.x, p.y, p.color, p.direction, p.frame, p.hat, p.scarf, 1);
    // Player name
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.strokeText(p.name, p.x, p.y - 38);
    ctx.fillText(p.name, p.x, p.y - 38);

    // Snowflakes
    if (state.currentRoom !== 'beach') {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      state.snowflakes.forEach(s => {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Particles
    state.particles.forEach(p => {
      ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${p.life / p.maxLife})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Chat bubbles above recent messages
    const recent = state.chatMessages.filter(m => Date.now() - m.time < 4000 && m.name === state.player.name);
    if (recent.length > 0) {
      const last = recent[recent.length - 1];
      drawChatBubble(ctx, p.x, p.y - 50, last.msg);
    }

    // NPC chat bubbles
    for (const npc of room.npcs || []) {
      const npcMsgs = state.chatMessages.filter(m => Date.now() - m.time < 5000 && m.name === npc.name);
      if (npcMsgs.length > 0) {
        drawChatBubble(ctx, npc.x, npc.y - 50, npcMsgs[npcMsgs.length - 1].msg);
      }
    }
  }

  // --- Draw Helpers ---
  function drawPenguin(c, x, y, color, dir, frame, hat, scarf, scale) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);

    const waddle = Math.sin(frame * 2) * 3;

    // Shadow
    c.fillStyle = 'rgba(0,0,0,0.15)';
    c.beginPath();
    c.ellipse(0, 22, 18, 6, 0, 0, Math.PI * 2);
    c.fill();

    // Body
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(0, 0, 16, 20, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.2)';
    c.lineWidth = 1;
    c.stroke();

    // Belly
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(0, 3, 10, 13, 0, 0, Math.PI * 2);
    c.fill();

    // Eyes
    if (dir === 'left') {
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(-6, -8, 5, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#000';
      c.beginPath();
      c.arc(-8, -7, 2.5, 0, Math.PI * 2);
      c.fill();
    } else if (dir === 'right') {
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(6, -8, 5, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#000';
      c.beginPath();
      c.arc(8, -7, 2.5, 0, Math.PI * 2);
      c.fill();
    } else if (dir === 'up') {
      // Show back
    } else {
      // Front face
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(-5, -8, 5, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(5, -8, 5, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#000';
      c.beginPath();
      c.arc(-4, -7, 2.5, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(6, -7, 2.5, 0, Math.PI * 2);
      c.fill();
    }

    // Beak
    if (dir !== 'up') {
      c.fillStyle = '#f39c12';
      c.beginPath();
      if (dir === 'left') {
        c.moveTo(-12, -4);
        c.lineTo(-18, -2);
        c.lineTo(-12, 0);
      } else if (dir === 'right') {
        c.moveTo(12, -4);
        c.lineTo(18, -2);
        c.lineTo(12, 0);
      } else {
        c.moveTo(-3, -2);
        c.lineTo(0, 3);
        c.lineTo(3, -2);
      }
      c.closePath();
      c.fill();
    }

    // Feet
    c.fillStyle = '#f39c12';
    c.beginPath();
    c.ellipse(-7 + waddle, 22, 7, 4, -0.2, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(7 + waddle, 22, 7, 4, 0.2, 0, Math.PI * 2);
    c.fill();

    // Flippers
    c.fillStyle = color;
    c.strokeStyle = 'rgba(0,0,0,0.2)';
    c.lineWidth = 1;
    // Left flipper
    c.beginPath();
    c.ellipse(-16, 2 + waddle, 4, 12, 0.3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Right flipper
    c.beginPath();
    c.ellipse(16, 2 - waddle, 4, 12, -0.3, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Scarf
    if (scarf) {
      c.fillStyle = scarf.color;
      c.beginPath();
      c.ellipse(0, -3, 14, 4, 0, 0, Math.PI * 2);
      c.fill();
      // Dangling part
      c.fillRect(8, -3, 5, 12);
      c.beginPath();
      c.arc(10.5, 12, 2.5, 0, Math.PI * 2);
      c.fill();
    }

    // Hat
    if (hat) {
      c.fillStyle = hat.color;
      if (hat.id === 'hat_gold') {
        // Crown
        c.beginPath();
        c.moveTo(-10, -20);
        c.lineTo(-10, -30);
        c.lineTo(-5, -25);
        c.lineTo(0, -33);
        c.lineTo(5, -25);
        c.lineTo(10, -30);
        c.lineTo(10, -20);
        c.closePath();
        c.fill();
        c.strokeStyle = '#c8a200';
        c.lineWidth = 1;
        c.stroke();
      } else {
        // Regular hat
        c.beginPath();
        c.ellipse(0, -20, 12, 4, 0, 0, Math.PI * 2);
        c.fill();
        c.fillRect(-8, -30, 16, 12);
        c.beginPath();
        c.arc(0, -30, 3, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }

  function drawCloud(c, x, y, size) {
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.arc(x, y, size * 0.4, 0, Math.PI * 2);
    c.arc(x + size * 0.3, y - size * 0.1, size * 0.35, 0, Math.PI * 2);
    c.arc(x + size * 0.6, y, size * 0.3, 0, Math.PI * 2);
    c.arc(x + size * 0.3, y + size * 0.1, size * 0.25, 0, Math.PI * 2);
    c.fill();
  }

  function drawChatBubble(c, x, y, text) {
    const maxWidth = 150;
    c.font = '11px Arial';
    const width = Math.min(c.measureText(text).width + 16, maxWidth);
    const bx = x - width / 2;
    const by = y - 20;

    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.strokeStyle = '#bdc3c7';
    c.lineWidth = 1;
    roundRect(c, bx, by, width, 22, 8);
    c.fill();
    c.stroke();

    // Arrow
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.beginPath();
    c.moveTo(x - 5, by + 22);
    c.lineTo(x, by + 28);
    c.lineTo(x + 5, by + 22);
    c.fill();

    c.fillStyle = '#2c3e50';
    c.textAlign = 'center';
    c.fillText(text.substring(0, 25), x, by + 15);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.arcTo(x + w, y, x + w, y + r, r);
    c.lineTo(x + w, y + h - r);
    c.arcTo(x + w, y + h, x + w - r, y + h, r);
    c.lineTo(x + r, y + h);
    c.arcTo(x, y + h, x, y + h - r, r);
    c.lineTo(x, y + r);
    c.arcTo(x, y, x + r, y, r);
    c.closePath();
  }

  function drawRoomObjects(room) {
    for (const obj of room.objects || []) {
      switch (obj.type) {
        case 'building':
          drawBuilding(ctx, obj);
          break;
        case 'tree':
          drawTree(ctx, obj.x, obj.y);
          break;
        case 'sign':
          drawSign(ctx, obj.x, obj.y, obj.text);
          break;
        case 'lamp':
          drawLamp(ctx, obj.x, obj.y);
          break;
        case 'umbrella':
          drawUmbrella(ctx, obj.x, obj.y);
          break;
        case 'surfboard':
          drawSurfboard(ctx, obj.x, obj.y);
          break;
        case 'water':
          drawWater(ctx, obj);
          break;
        case 'mountain_bg':
          drawMountainBg(ctx, obj.x, obj.y);
          break;
        case 'igloo':
          drawIgloo(ctx, obj.x, obj.y);
          break;
        case 'mat':
          ctx.fillStyle = '#8B0000';
          ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
          ctx.strokeStyle = '#FFD700';
          ctx.lineWidth = 2;
          ctx.strokeRect(obj.x + 5, obj.y + 5, obj.w - 10, obj.h - 10);
          break;
        case 'scroll':
          ctx.fillStyle = '#F5DEB3';
          ctx.fillRect(obj.x, obj.y, 40, 60);
          ctx.strokeStyle = '#8B4513';
          ctx.lineWidth = 2;
          ctx.strokeRect(obj.x, obj.y, 40, 60);
          ctx.fillStyle = '#8B4513';
          ctx.font = '20px serif';
          ctx.textAlign = 'center';
          ctx.fillText('巻', obj.x + 20, obj.y + 40);
          break;
        case 'lantern':
          ctx.fillStyle = '#e74c3c';
          ctx.beginPath();
          ctx.ellipse(obj.x, obj.y, 12, 18, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f1c40f';
          ctx.beginPath();
          ctx.arc(obj.x, obj.y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#c0392b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(obj.x, obj.y - 18);
          ctx.lineTo(obj.x, obj.y - 30);
          ctx.stroke();
          break;
        case 'counter':
          ctx.fillStyle = '#8B4513';
          ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
          ctx.fillStyle = '#A0522D';
          ctx.fillRect(obj.x, obj.y, obj.w, 10);
          break;
        case 'oven':
          ctx.fillStyle = '#696969';
          ctx.fillRect(obj.x, obj.y, 80, 70);
          ctx.fillStyle = '#FF4500';
          ctx.fillRect(obj.x + 10, obj.y + 20, 25, 25);
          ctx.fillRect(obj.x + 45, obj.y + 20, 25, 25);
          ctx.fillStyle = '#333';
          ctx.fillRect(obj.x + 10, obj.y + 5, 60, 10);
          break;
        case 'table':
          ctx.fillStyle = '#8B4513';
          ctx.fillRect(obj.x, obj.y, 60, 5);
          ctx.fillRect(obj.x + 5, obj.y + 5, 5, 30);
          ctx.fillRect(obj.x + 50, obj.y + 5, 5, 30);
          break;
      }
    }
  }

  function drawBuilding(c, obj) {
    // Building body
    c.fillStyle = obj.color;
    c.fillRect(obj.x, obj.y, obj.w, obj.h);

    // Roof
    c.fillStyle = darkenColor(obj.color, 30);
    c.beginPath();
    c.moveTo(obj.x - 10, obj.y);
    c.lineTo(obj.x + obj.w / 2, obj.y - 30);
    c.lineTo(obj.x + obj.w + 10, obj.y);
    c.closePath();
    c.fill();

    // Snow on roof
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(obj.x - 5, obj.y);
    c.lineTo(obj.x + obj.w / 2, obj.y - 25);
    c.lineTo(obj.x + obj.w + 5, obj.y);
    c.closePath();
    c.fill();

    // Door
    c.fillStyle = darkenColor(obj.color, 50);
    c.fillRect(obj.x + obj.w / 2 - 15, obj.y + obj.h - 40, 30, 40);

    // Windows
    c.fillStyle = '#f1c40f';
    c.fillRect(obj.x + 15, obj.y + 20, 25, 20);
    c.fillRect(obj.x + obj.w - 40, obj.y + 20, 25, 20);
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(obj.x + 27.5, obj.y + 20);
    c.lineTo(obj.x + 27.5, obj.y + 40);
    c.moveTo(obj.x + 15, obj.y + 30);
    c.lineTo(obj.x + 40, obj.y + 30);
    c.stroke();

    // Label
    c.fillStyle = '#fff';
    c.font = 'bold 13px Arial';
    c.textAlign = 'center';
    c.strokeStyle = '#000';
    c.lineWidth = 2;
    c.strokeText(obj.label, obj.x + obj.w / 2, obj.y + obj.h + 15);
    c.fillText(obj.label, obj.x + obj.w / 2, obj.y + obj.h + 15);
  }

  function drawTree(c, x, y) {
    // Trunk
    c.fillStyle = '#6d4c41';
    c.fillRect(x - 5, y + 20, 10, 25);

    // Leaves (snow-covered)
    c.fillStyle = '#27ae60';
    c.beginPath();
    c.moveTo(x, y - 25);
    c.lineTo(x - 20, y + 5);
    c.lineTo(x + 20, y + 5);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(x, y - 15);
    c.lineTo(x - 25, y + 20);
    c.lineTo(x + 25, y + 20);
    c.closePath();
    c.fill();

    // Snow
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(x, y - 25);
    c.lineTo(x - 12, y - 8);
    c.lineTo(x + 12, y - 8);
    c.closePath();
    c.fill();
  }

  function drawSign(c, x, y, text) {
    c.fillStyle = '#6d4c41';
    c.fillRect(x + 8, y, 4, 30);
    c.fillStyle = '#8B4513';
    c.fillRect(x - 5, y - 5, 30, 18);
    c.fillStyle = '#fff';
    c.font = '9px Arial';
    c.textAlign = 'center';
    c.fillText(text, x + 10, y + 8);
  }

  function drawLamp(c, x, y) {
    c.fillStyle = '#333';
    c.fillRect(x - 2, y, 4, 60);
    c.fillStyle = '#f1c40f';
    c.beginPath();
    c.arc(x, y, 8, 0, Math.PI * 2);
    c.fill();
    // Glow
    const grad = c.createRadialGradient(x, y, 0, x, y, 25);
    grad.addColorStop(0, 'rgba(241,196,15,0.3)');
    grad.addColorStop(1, 'rgba(241,196,15,0)');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(x, y, 25, 0, Math.PI * 2);
    c.fill();
  }

  function drawUmbrella(c, x, y) {
    c.fillStyle = '#e74c3c';
    c.beginPath();
    c.arc(x, y - 10, 25, Math.PI, 0);
    c.fill();
    c.fillStyle = '#f1c40f';
    c.beginPath();
    c.arc(x, y - 10, 25, Math.PI, Math.PI + Math.PI / 3);
    c.fill();
    c.fillStyle = '#8B4513';
    c.fillRect(x - 1.5, y - 10, 3, 40);
  }

  function drawSurfboard(c, x, y) {
    c.save();
    c.translate(x, y);
    c.rotate(0.3);
    c.fillStyle = '#3498db';
    c.beginPath();
    c.ellipse(0, 0, 8, 35, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f1c40f';
    c.fillRect(-4, -10, 8, 3);
    c.restore();
  }

  function drawWater(c, obj) {
    c.fillStyle = '#3498db';
    c.fillRect(obj.x, obj.y, obj.w, obj.h);
    // Waves
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.lineWidth = 2;
    for (let i = 0; i < obj.w; i += 30) {
      c.beginPath();
      c.moveTo(obj.x + i, obj.y + 10);
      c.quadraticCurveTo(obj.x + i + 15, obj.y + 5, obj.x + i + 30, obj.y + 10);
      c.stroke();
    }
  }

  function drawMountainBg(c, x, y) {
    // Big mountain
    c.fillStyle = '#95a5a6';
    c.beginPath();
    c.moveTo(x, y + 200);
    c.lineTo(x + 150, y);
    c.lineTo(x + 300, y + 200);
    c.closePath();
    c.fill();

    // Snow cap
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(x + 120, y + 40);
    c.lineTo(x + 150, y);
    c.lineTo(x + 180, y + 40);
    c.closePath();
    c.fill();
  }

  function drawIgloo(c, x, y) {
    c.fillStyle = '#ecf0f1';
    c.beginPath();
    c.arc(x + 40, y + 50, 40, Math.PI, 0);
    c.fill();
    c.fillRect(x, y + 50, 80, 10);

    // Door
    c.fillStyle = '#3498db';
    c.beginPath();
    c.arc(x + 40, y + 55, 12, Math.PI, 0);
    c.fill();

    // Ice blocks
    c.strokeStyle = 'rgba(189,195,199,0.5)';
    c.lineWidth = 1;
    for (let angle = Math.PI; angle > 0; angle -= 0.3) {
      const rx = x + 40 + Math.cos(angle) * 40;
      const ry = y + 50 + Math.sin(angle) * 40;
      c.beginPath();
      c.moveTo(rx - 5, ry);
      c.lineTo(rx + 5, ry);
      c.stroke();
    }
  }

  function darkenColor(hex, amount) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - amount);
    const g = Math.max(0, ((num >> 8) & 0x00FF) - amount);
    const b = Math.max(0, (num & 0x0000FF) - amount);
    return `rgb(${r},${g},${b})`;
  }

  return { init, closeMiniGame, toggleShop, toggleInventory, toggleMap };
})();

window.addEventListener('DOMContentLoaded', Game.init);
