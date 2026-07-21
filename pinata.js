(function() {
  const zone = document.getElementById('pinataZone');
  const img = document.getElementById('pinataImg');
  const hitCountEl = document.getElementById('hitCount');
  const hitRateEl = document.getElementById('hitRate');
  const celebrateText = document.getElementById('celebrateText');
  const cursorTool = document.getElementById('cursorTool');

  const IDLE_SRC = "nitin1.png";
  const HIT_SRC  = "nitin2.png";
  const TOOL_SRC = "chappal2.png";

  const HIT_SOUND_SRC         = "whack.mp3";       // plays on every single hit
  const CELEBRATION_SOUND_SRC = "celebration.mp3"; // plays on every milestone
  const BREAK_SOUND_SRC       = "groan.mp3";        // plays ONLY when the piñata fully breaks

  // The piñata image stays idle until this many hits, then switches to HIT_SRC for good.
  const HITS_TO_BREAK = 150;
  let broken = false;

  let hitCount = 0;
  let lastHitTime = 0;
  const HIT_COOLDOWN_MS = 90; // prevents a single pass over the image from registering as many hits
  let hitTimestamps = [];

  const milestones = {
    10: "\"lol u think this stops me? mwahaha i love moneh\"",
    20: "\"im so corrupt daddy~\"",
    30: "\"i love fucking (over) indians yknow...\"",
    35: "\"lowkey them sugarcane plants are so rideable\"",
    45: "\"god moneh my love\"",
    65: "\"baby dheere se karo... dard hora h mei cream kardunga...\"",
    80: "\"ahhh STOP\"",
    100: "\"man i will kill you ok? i have done it before!!!\"",
    120: "\"i mean i did rape and kill a child but yknow, it's India :D\"",
    130: "\"oh no! i am dying! ahhhhhhhhhhh\"",
    150: "\"am ded lol, corruption still exists tho :D\""
  };

  // ---- Audio: everything plays from files instead of being synthesized ----
  const hitSound = new Audio(HIT_SOUND_SRC);
  hitSound.audio = 0.5;
  hitSound.preload = 'auto';

  const celebrationSound = new Audio(CELEBRATION_SOUND_SRC);
  celebrationSound.preload = 'auto';

  const breakSound = new Audio(BREAK_SOUND_SRC);
  breakSound.preload = 'auto';

  function playFile(audioEl) {
    // Clone the node on each play so rapid/overlapping triggers each get
    // their own playback instead of cutting the previous one off.
    const sound = audioEl.cloneNode();
    sound.play().catch(() => {
      // Playback can be blocked until the user interacts with the page;
      // it will succeed on the next click once audio is unlocked.
    });
  }

  function playWhackSound() { playFile(hitSound); }
  function playCelebrationSound() { playFile(celebrationSound); }
  function playBreakSound() { playFile(breakSound); }

  // ---- Visual effects ----
  function spawnBurstLabel(x, y) {
    const burst = document.createElement('div');
    burst.className = 'burst';
    burst.textContent = 'fuck you';
    burst.style.left = x + 'px';
    burst.style.top = y + 'px';
    zone.appendChild(burst);
    setTimeout(() => burst.remove(), 700);
  }

  function spawnConfetti() {
    const colors = ['#a55eea', '#feca57', '#1dd1a1', '#54a0ff', '#ff6b6b'];
    for (let i = 0; i < 40; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti';
      piece.style.left = Math.random() * 100 + 'vw';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDuration = (2 + Math.random() * 1.5) + 's';
      piece.style.opacity = 0.9;
      document.body.appendChild(piece);
      setTimeout(() => piece.remove(), 4000);
    }
  }

  function updateHitRate() {
    const nowMs = Date.now();
    hitTimestamps.push(nowMs);
    hitTimestamps = hitTimestamps.filter(t => nowMs - t <= 3000);
    const rate = hitTimestamps.length / 3;
    hitRateEl.textContent = rate.toFixed(1);
  }

  let toolAnimTimer = null;
  function flashCursorTool() {
    cursorTool.classList.remove('swing');
    void cursorTool.offsetWidth; // restart animation
    cursorTool.classList.add('swing');
    clearTimeout(toolAnimTimer);
    toolAnimTimer = setTimeout(() => {
      cursorTool.classList.remove('swing');
    }, 200);
  }

  function registerHit(clientX, clientY) {
    const nowMs = Date.now();
    if (nowMs - lastHitTime < HIT_COOLDOWN_MS) return;
    lastHitTime = nowMs;

    hitCount++;
    hitCountEl.textContent = hitCount;
    hitCountEl.style.transform = 'scale(1.25)';
    setTimeout(() => { hitCountEl.style.transform = 'scale(1)'; }, 140);

    updateHitRate();
    playWhackSound();
    flashCursorTool();

    // violent shake animation plays on every hit
    zone.classList.remove('hit');
    void zone.offsetWidth; // restart animation
    zone.classList.add('hit');

    // floating +1 label near hit point
    const rect = zone.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    spawnBurstLabel(localX, localY);

    // milestone celebration
    if (milestones[hitCount]) {
      celebrateText.textContent = milestones[hitCount];
      playCelebrationSound();
      spawnConfetti();
      
    }

    // The piñata switches image permanently once the break threshold is reached,
    // and an extra sound plays alongside the celebration sound at that moment.
    if (!broken && hitCount >= HITS_TO_BREAK) {
      broken = true;
      img.src = HIT_SRC;
      playBreakSound();
    }
  }

  // ---- Custom cursor tool (follows pointer, shows idle/hit state) ----
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return; // no persistent cursor on touch
    cursorTool.style.display = 'block';
    cursorTool.style.left = e.clientX + 'px';
    cursorTool.style.top = e.clientY + 'px';
  });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    cursorTool.style.left = e.clientX + 'px';
    cursorTool.style.top = e.clientY + 'px';
  });

  document.addEventListener('mouseleave', () => {
    cursorTool.style.display = 'none';
  });

  // ---- Pointer handling (mouse + touch + trackpad, unified) ----
  // A hit only registers on an actual click/tap (pointerdown) — hovering
  // or moving the cursor across the image does nothing by itself.
  img.addEventListener('pointerdown', (e) => {
    registerHit(e.clientX, e.clientY);
    e.preventDefault();
  });

  // Prevent scrolling/zooming while interacting on touch devices
  img.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  img.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  // decay hit rate display even when idle
  setInterval(updateHitRate, 500);
})();
